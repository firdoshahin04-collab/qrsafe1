import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'

/** Payment ledger view (Finance Manager role). */
export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PAYMENTS_VIEW)
  if (error) return error

  const url = new URL(req.url)
  const payment = url.searchParams.get('payment') || ''
  const page = Math.max(parseInt(url.searchParams.get('page') || '1'), 1)
  const per = Math.min(parseInt(url.searchParams.get('per') || '25'), 50)

  const where: Record<string, unknown> = { paymentStatus: { in: ['PAID', 'REFUNDED', 'PENDING', 'FAILED'] } }
  if (payment) where.paymentStatus = payment

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * per,
      take: per,
      select: { id: true, ref: true, email: true, total: true, paymentStatus: true, paymentMethod: true, paymentRef: true, createdAt: true, updatedAt: true, status: true },
    }),
  ])

  const paid = orders.filter((o) => o.paymentStatus === 'PAID').reduce((s, o) => s + o.total, 0)
  const refunded = orders.filter((o) => o.paymentStatus === 'REFUNDED').reduce((s, o) => s + o.total, 0)

  return ok({ orders, total, page, pages: Math.ceil(total / per), summary: { collected: paid, refunded } })
}
