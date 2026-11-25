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
      include: { items: true },
    }),
  ])
  return ok({ orders, total, page, pages: Math.ceil(total / per) })
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  action: z.enum(['set_status', 'set_payment', 'refund', 'note']),
  status: z.enum(['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'REFUNDED', 'FAILED']).optional(),
  paymentRef: z.string().trim().max(80).optional(),
  note: z.string().trim().max(500).optional(),
  refundAmount: z.number().int().min(0).optional(),
})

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
    updated = await db.order.update({ where: { id }, data: { status: parsed.data.status } })
    await audit({ actor: admin, action: 'ORDER_STATUS_UPDATED', target: order.ref, detail: { status: parsed.data.status } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'ORDER', title: `Order ${order.ref} updated`, body: `Your order status is now ${parsed.data.status}.`, link: 'orders' })
    }
  } else if (action === 'set_payment' && parsed.data.paymentStatus) {
    updated = await db.order.update({ where: { id }, data: { paymentStatus: parsed.data.paymentStatus, paymentRef: parsed.data.paymentRef || order.paymentRef } })
    await audit({ actor: admin, action: 'ORDER_PAYMENT_UPDATED', target: order.ref, detail: { paymentStatus: parsed.data.paymentStatus, paymentRef: parsed.data.paymentRef } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'PAYMENT', title: `Payment updated for ${order.ref}`, body: `Payment status is now ${parsed.data.paymentStatus}.`, link: 'orders' })
    }
  } else if (action === 'refund') {
    const amount = parsed.data.refundAmount ?? order.total
    if (order.paymentStatus !== 'PAID') return fail('Only paid orders can be refunded', 400)
    updated = await db.order.update({ where: { id }, data: { paymentStatus: 'REFUNDED', status: 'CANCELLED' } })
    await audit({ actor: admin, action: 'REFUND_PROCESSED', target: order.ref, detail: { amount, authorizedBy: admin.email } })
    if (order.userId) {
      await notify({ userId: order.userId, type: 'PAYMENT', title: `Refund processed for ${order.ref}`, body: 'Your refund has been recorded. It may take 3-5 business days to reflect.', link: 'orders' })
    }
  } else if (action === 'note' && parsed.data.note) {
    updated = await db.order.update({ where: { id }, data: { notes: parsed.data.note } })
    await audit({ actor: admin, action: 'ORDER_NOTE_ADDED', target: order.ref })
  }

  return ok({ order: updated })
}

async function hasPerm(req: NextRequest, perm: string) {
  const { getAdminFromReq } = await import('@/lib/auth')
  const { hasPermission } = await import('@/lib/permissions')
  const admin = await getAdminFromReq(req)
  return admin ? hasPermission(admin, [perm as never]) : false
}
