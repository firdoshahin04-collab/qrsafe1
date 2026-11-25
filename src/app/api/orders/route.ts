import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { randomRef } from '@/lib/crypto'
import { notify } from '@/lib/notify'

/** Customer order history. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  })
  return ok({ orders })
}

const CREATE = z.object({
  items: z.array(z.object({ productId: z.string(), name: z.string().max(120), qty: z.number().int().min(1).max(20), price: z.number().int().min(0) })).min(1).max(20),
  shipping: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(8).max(20),
    line1: z.string().trim().min(4).max(160),
    line2: z.string().trim().max(160).optional().or(z.literal('')),
    city: z.string().trim().min(2).max(60),
    state: z.string().trim().min(2).max(60),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  }),
  paymentMethod: z.enum(['UPI_MANUAL', 'COD']),
})

/**
 * Place an order. Shipping information is stored separately from QR
 * profile data (Section 8.6) and never touches public profiles.
 * Payment runs in PENDING_MANUAL mode: no gateway credentials are
 * configured, so orders await manual UPI confirmation (see SECURITY.md).
 */
export async function POST(req: NextRequest) {
  const limited = (await import('@/lib/api')).guard('order', 8, 30 * 60 * 1000, req)
  if (limited) return limited

  const { user, error } = await requireUser(req)
  if (error) return error

  const commerceEnabled = (await db.systemSetting.findUnique({ where: { key: 'commerce.enabled' } }))?.value !== 'false'
  if (!commerceEnabled) return fail('Ordering is temporarily unavailable.', 403)

  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const { items, shipping, paymentMethod } = parsed.data

  // Server-side price authority: prices come from the DB, never the client.
  const productIds = items.map((i) => i.productId)
  const products = await db.product.findMany({ where: { id: { in: productIds }, active: true } })
  const priceMap = new Map(products.map((p) => [p.id, p]))
  let subtotal = 0
  const orderItems: Array<{ productId: string; name: string; qty: number; price: number }> = []
  for (const line of items) {
    const p = priceMap.get(line.productId)
    if (!p) return fail(`Product unavailable: ${line.name}`, 400)
    const price = p.price
    const qty = line.qty
    subtotal += price * qty
    orderItems.push({ productId: p.id, name: p.name, qty, price })
  }

  const order = await db.order.create({
    data: {
      ref: randomRef('ORD'),
      userId: user.id,
      email: user.email,
      items: { create: orderItems },
      subtotal,
      total: subtotal,
      status: 'PLACED',
      paymentStatus: 'PENDING',
      paymentMethod,
      shipping: JSON.stringify(shipping),
    },
    include: { items: true },
  })

  await notify({
    userId: user.id,
    type: 'ORDER',
    title: 'Order placed',
    body: `Order ${order.ref} was placed successfully. You can track its status in your Orders page.`,
    link: 'orders',
  })

  return ok({ order }, 201)
}
