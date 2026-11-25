import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { verifyAuditChain } from '@/lib/audit'

/** Admin overview - real operational metrics only. */
export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.DASHBOARD_VIEW)
  if (error) return error

  const [customers, activeCustomers, totalQrs, activeQrs, pausedQrs, revokedQrs, orders, pendingPayments, openTickets, securityAlerts, newReports, lostCases, recoveredCases] =
    await Promise.all([
      db.user.count(),
      db.user.count({ where: { status: 'ACTIVE' } }),
      db.qrIdentity.count(),
      db.qrIdentity.count({ where: { status: 'ACTIVE' } }),
      db.qrIdentity.count({ where: { status: 'PAUSED' } }),
      db.qrIdentity.count({ where: { status: 'REVOKED' } }),
      db.order.count(),
      db.order.count({ where: { paymentStatus: 'PENDING' } }),
      db.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      db.securityEvent.count({ where: { severity: { in: ['MEDIUM', 'HIGH'] }, createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
      db.foundReport.count({ where: { status: 'NEW' } }),
      db.item.count({ where: { state: 'LOST' } }),
      db.recoveryCase.count({ where: { status: 'RECOVERED' } }),
    ])

  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 180)
  const scans = await db.scanEvent.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } })

  // Stock health metrics: threshold is admin-configurable via system settings.
  const thresholdRaw = (await db.systemSetting.findUnique({ where: { key: 'inventory.lowStockThreshold' } }))?.value
  const thresholdNum = parseInt(thresholdRaw ?? '', 10)
  const lowStockThreshold = Number.isNaN(thresholdNum) ? 20 : thresholdNum
  const [lowStock, outOfStock] = await Promise.all([
    db.product.count({ where: { stock: { gt: 0, lte: lowStockThreshold } } }),
    db.product.count({ where: { stock: 0 } }),
  ])
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() - (5 - i))
    const key = d.toISOString().slice(0, 7)
    return { month: key, scans: scans.filter((s) => s.createdAt.toISOString().slice(0, 7) === key).length }
  })

  const recentActions = await db.adminAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 6 })
  const chain = await verifyAuditChain()

  return ok({
    metrics: {
      customers,
      activeCustomers,
      totalQrs,
      activeQrs,
      pausedQrs,
      revokedQrs,
      orders,
      pendingPayments,
      openTickets,
      securityAlerts,
      newReports,
      lostCases,
      recoveredCases,
      lowStock,
      outOfStock,
    },
    monthly,
    recentActions,
    auditChainOk: chain.ok,
  })
}
