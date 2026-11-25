import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser, guard } from '@/lib/api'
import { randomRef } from '@/lib/crypto'
import { notify } from '@/lib/notify'

/** Minimal shape of a product detailsSchema entry needed for order validation. */
interface ProductSchemaField {
  key: string
  label: string
  required?: unknown
}

/** Customer order history. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
  })
  return ok({ orders })
}

const CREATE = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        name: z.string().max(120),
        qty: z.number().int().min(1).max(20),
        price: z.number().int().min(0),
        details: z.record(z.string(), z.string().max(500)).optional(),
      }),
    )
    .min(1)
    .max(20),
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

/** Local defensive parser (kept independent from the public catalogue module). */
function parseProductSchema(raw: string | null | undefined): ProductSchemaField[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (f): f is ProductSchemaField =>
        typeof f === 'object' &&
        f !== null &&
        !Array.isArray(f) &&
        typeof (f as Record<string, unknown>).key === 'string' &&
        typeof (f as Record<string, unknown>).label === 'string',
    )
  } catch {
    return []
  }
}

/**
 * Place an order. Shipping information is stored separately from QR
 * profile data (Section 8.6) and never touches public profiles.
 * Payment runs in PENDING_MANUAL mode: no gateway credentials are
 * configured, so orders await manual UPI confirmation (see SECURITY.md).
 * Prices and stock are server-authoritative; customization details are
 * validated against each product's detailsSchema and stripped of unknown keys.
 */
export async function POST(req: NextRequest) {
  const limited = guard('order', 8, 30 * 60 * 1000, req)
  if (limited) return limited

  const { user, error } = await requireUser(req)
  if (error) return error

  const commerceEnabled = (await db.systemSetting.findUnique({ where: { key: 'commerce.enabled' } }))?.value !== 'false'
  if (!commerceEnabled) return fail('Ordering is temporarily unavailable.', 403)

  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const { items, shipping, paymentMethod } = parsed.data

  // Server-side price authority: prices come from the DB, never the client.
  const productIds = [...new Set(items.map((i) => i.productId))]
  const products = await db.product.findMany({ where: { id: { in: productIds }, active: true } })
  const productMap = new Map(products.map((p) => [p.id, p]))

  let subtotal = 0
  const orderItems: Array<{ productId: string; name: string; qty: number; price: number; details: string | null }> = []
  const stockUpdates: Array<{ productId: string; qty: number }> = []
  const qtyByProduct = new Map<string, number>()

  for (const line of items) {
    const p = productMap.get(line.productId)
    if (!p) return fail(`Product unavailable: ${line.name}`, 409)

    // Aggregate duplicate lines so combined quantity cannot exceed stock.
    const totalQty = (qtyByProduct.get(p.id) ?? 0) + line.qty
    if (p.stock < totalQty) return fail(`Only ${p.stock} left in stock for ${p.name}`, 409)
    qtyByProduct.set(p.id, totalQty)

    // Validate customization details against the product's detailsSchema.
    const schema = parseProductSchema(p.detailsSchema)
    const provided = line.details ?? {}
    const cleaned: Record<string, string> = {}
    for (const field of schema) {
      const value = provided[field.key]
      if (field.required === true && (typeof value !== 'string' || value.trim() === '')) {
        return fail(`"${field.label}" is required for ${p.name}`, 400)
      }
      if (typeof value === 'string') cleaned[field.key] = value
    }

    subtotal += p.price * line.qty
    orderItems.push({
      productId: p.id,
      name: p.name,
      qty: line.qty,
      price: p.price,
      details: Object.keys(cleaned).length > 0 ? JSON.stringify(cleaned) : null,
    })
  }
  for (const [productId, qty] of qtyByProduct) stockUpdates.push({ productId, qty })

  // One atomic transaction: order + items, stock decrement, initial tracking event.
  const created = await db.$transaction(async (tx) => {
    const order = await tx.order.create({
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
    })
    for (const s of stockUpdates) {
      await tx.product.update({ where: { id: s.productId }, data: { stock: { decrement: s.qty } } })
    }
    await tx.orderEvent.create({ data: { orderId: order.id, status: 'PLACED', note: 'Order received' } })
    return order
  })

  const order = await db.order.findUnique({
    where: { id: created.id },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
  })

  await notify({
    userId: user.id,
    type: 'ORDER',
    title: 'Order placed',
    body: `Order ${created.ref} was placed successfully. You can track its status in your Orders page.`,
    link: 'orders',
  })

  return ok({ order }, 201)
}
