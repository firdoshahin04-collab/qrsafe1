import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, fail, guard } from '@/lib/api'

const REF_PATTERN = /^ORD-[A-Z0-9]{4,12}$/

/**
 * Public order tracking. No auth; rate limited. Exposes only non-private
 * fields: never shipping address, buyer email or customization details.
 */
export async function GET(req: NextRequest) {
  const limited = guard('track', 30, 5 * 60 * 1000, req)
  if (limited) return limited

  const ref = (new URL(req.url).searchParams.get('ref') || '').trim().toUpperCase()
  if (!REF_PATTERN.test(ref)) {
    return fail('Enter a valid order reference, for example ORD-4F2A9C.', 400)
  }

  const order = await db.order.findUnique({
    where: { ref },
    select: {
      ref: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      carrier: true,
      trackingCode: true,
      createdAt: true,
      updatedAt: true,
      items: { select: { name: true, qty: true } },
      events: { select: { status: true, note: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
    },
  })

  if (!order) {
    return fail('No order found with this reference. Check the ORD- number and try again.', 404)
  }

  return ok({ order })
}
