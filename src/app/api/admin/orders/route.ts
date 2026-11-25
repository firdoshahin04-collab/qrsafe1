import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notify'

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.ORDERS_VIEW)
  if (error) return error

  const url = new URL(req.url)
  const q = url.searchParams.get('q')?.trim() || ''
  const status = url.searchParams.get('status') || ''
  const payment = url.searchParams.get('payment') || ''
  const page = Math.max(parseInt(url.searchParams.get('page') || '1'), 1)
  const per = Math.min(parseInt(url.searchParams.get('per') || '20'), 50)

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (payment) where.paymentStatus = payment
  if (q) where.OR = [{ ref: { contains: q.toUpperCase() } }, { email: { contains: q.toLowerCase() } }]

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * per,
      take: per,
      include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
    }),
  ])
  return ok({ orders, total, page, pages: Math.ceil(total / per) })
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  action: z.enum(['set_status', 'set_payment', 'refund', 'note', 'set_tracking']),
  status: z.enum(['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'REFUNDED', 'FAILED']).optional(),
  paymentRef: z.string().trim().max(80).optional(),
  note: z.string().trim().max(500).optional(),
  refundAmount: z.number().int().min(0).optional(),
  trackingCode: z.string().trim().max(60).optional(),
  carrier: z.string().trim().max(60).optional(),
})

/** Human-readable tracking event note per status transition. */
function statusEventNote(status: string, carrier?: string, trackingCode?: string): string {
  switch (status) {
    case 'CONFIRMED':
      return 'Order confirmed by our team'
    case 'PACKED':
      return 'Packed and ready to ship'
    case 'SHIPPED': {
      let note = 'Shipped'
      if (carrier) note += ` via ${carrier}`
      if (trackingCode) note += ` - Tracking ${trackingCode}`
      return note
    }
    case 'DELIVERED':
      return 'Delivered'
    case 'CANCELLED':
      return 'Order cancelled'
    default:
      return 'Order received'
  }
}

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.ORDERS_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const { id, action } = parsed.data

  const order = await db.order.findUnique({ where: { id }, include: { items: true } })
  if (!order) return fail('Order not found', 404)

  // Role-specific authorization for payment actions.
  if (action === 'set_payment' && !(await hasPerm(req, PERMISSIONS.PAYMENTS_MANAGE))) {
    return fail('Payment updates require the Finance Manager or Super Admin role.', 403)
  }
  if (action === 'refund' && !(await hasPerm(req, PERMISSIONS.REFUNDS_PROCESS))) {
    return fail('Refunds require the Finance Manager or Super Admin role.', 403)
  }

  let updated = order
  if (action === 'set_status' && parsed.data.status) {
    if (parsed.data.status === 'CANCELLED' && order.paymentStatus === 'PAID') {
      return fail('Cancel the payment first or process a refund before cancelling a paid order.', 400)
    }
    const newStatus = parsed.data.status
    const statusChanged = newStatus !== order.status

    // Allow carrier/tracking to ride along when marking an order as shipped.
    // One atomic transaction: status update, tracking event, stock restore on cancellation.
    updated = await db.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id },
        include: { items: true, events: { orderBy: { createdAt: "asc" } } },
        data: {
          status: newStatus,
          ...(newStatus === 'SHIPPED' && parsed.data.trackingCode !== undefined
            ? { trackingCode: parsed.data.trackingCode || null }
            : {}),
          ...(newStatus === 'SHIPPED' && parsed.data.carrier !== undefined ? { carrier: parsed.data.carrier || null } : {}),
        },
      })
      if (statusChanged) {
        await tx.orderEvent.create({
          data: { orderId: id, status: newStatus, note: statusEventNote(newStatus, parsed.data.carrier, parsed.data.trackingCode) },
        })
      }
      // Restore stock exactly once, only on a fresh transition into CANCELLED.
      if (newStatus === 'CANCELLED' && order.status !== 'CANCELLED') {
        for (const item of order.items) {
          if (!item.productId) continue
          // updateMany is safe when the product was deleted (no-op instead of throw).
          await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.qty } } })
        }
      }
      return o
    })

    await audit({ actor: admin, action: 'ORDER_STATUS_UPDATED', target: order.ref, detail: { status: newStatus } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'ORDER', title: `Order ${order.ref} updated`, body: `Your order status is now ${newStatus}.`, link: 'orders' })
    }
  } else if (action === 'set_payment' && parsed.data.paymentStatus) {
    updated = await db.order.update({ where: { id }, include: { items: true, events: { orderBy: { createdAt: "asc" } } }, data: { paymentStatus: parsed.data.paymentStatus, paymentRef: parsed.data.paymentRef || order.paymentRef } })
    await audit({ actor: admin, action: 'ORDER_PAYMENT_UPDATED', target: order.ref, detail: { paymentStatus: parsed.data.paymentStatus, paymentRef: parsed.data.paymentRef } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'PAYMENT', title: `Payment updated for ${order.ref}`, body: `Payment status is now ${parsed.data.paymentStatus}.`, link: 'orders' })
    }
  } else if (action === 'refund') {
    const amount = parsed.data.refundAmount ?? order.total
    if (order.paymentStatus !== 'PAID') return fail('Only paid orders can be refunded', 400)
    updated = await db.order.update({ where: { id }, include: { items: true, events: { orderBy: { createdAt: "asc" } } }, data: { paymentStatus: 'REFUNDED', status: 'CANCELLED' } })
    await audit({ actor: admin, action: 'REFUND_PROCESSED', target: order.ref, detail: { amount, authorizedBy: admin.email } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'PAYMENT', title: `Refund processed for ${order.ref}`, body: 'Your refund has been recorded. It may take 3-5 business days to reflect.', link: 'orders' })
    }
  } else if (action === 'note' && parsed.data.note) {
    updated = await db.order.update({ where: { id }, include: { items: true, events: { orderBy: { createdAt: "asc" } } }, data: { notes: parsed.data.note } })
    await audit({ actor: admin, action: 'ORDER_NOTE_ADDED', target: order.ref })
  } else if (action === 'set_tracking') {
    const { trackingCode, carrier } = parsed.data
    if (!trackingCode && !carrier) {
      return fail('Provide a tracking code or a carrier to update shipment tracking.', 400)
    }
    const data = {
      ...(trackingCode !== undefined ? { trackingCode: trackingCode || null } : {}),
      ...(carrier !== undefined ? { carrier: carrier || null } : {}),
    }
    updated = await db.order.update({ where: { id }, include: { items: true, events: { orderBy: { createdAt: "asc" } } }, data })
    await audit({ actor: admin, action: 'ORDER_TRACKING_UPDATED', target: order.ref, detail: { trackingCode: trackingCode || null, carrier: carrier || null } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'ORDER', title: `Tracking updated for ${order.ref}`, body: 'Your order has new shipment tracking details. See your Orders page.', link: 'orders' })
    }
  }

  return ok({ order: updated })
}

async function hasPerm(req: NextRequest, perm: string) {
  const { getAdminFromReq } = await import('@/lib/auth')
  const { hasPermission } = await import('@/lib/permissions')
  const admin = await getAdminFromReq(req)
  return admin ? hasPermission(admin, [perm as never]) : false
}
