import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'

/** Aggregated, privacy-preserving analytics for the business. */
export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.ANALYTICS_VIEW)
  if (error) return error

  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 180)

  const [scans, signups, orders, cases] = await Promise.all([
    db.scanEvent.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.order.findMany({ select: { total: true, paymentStatus: true, status: true, createdAt: true } }),
    db.recoveryCase.findMany({ where: { createdAt: { gte: since } }, select: { status: true } }),
  ])

  const scanMonthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() - (5 - i))
    const key = d.toISOString().slice(0, 7)
    return { month: key, scans: scans.filter((s) => s.createdAt.toISOString().slice(0, 7) === key).length }
  })
  const signupMonthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() - (5 - i))
    const key = d.toISOString().slice(0, 7)
    return { month: key, signups: signups.filter((s) => s.createdAt.toISOString().slice(0, 7) === key).length }
  })

  const revenue = orders.filter((o) => o.paymentStatus === 'PAID').reduce((s, o) => s + o.total, 0)
  const categories = await db.qrIdentity.groupBy({ by: ['category'], _count: { category: true } })

  return ok({
    scanMonthly,
    signupMonthly,
    revenue,
    ordersByStatus: orders.reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1
      return acc
    }, {}),
    recovery: {
      total: cases.length,
      recovered: cases.filter((c) => c.status === 'RECOVERED').length,
    },
    topCategories: categories.sort((a, b) => b._count.category - a._count.category).slice(0, 6),
  })
}
