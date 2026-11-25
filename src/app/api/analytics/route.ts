import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

/** Privacy-preserving analytics: aggregates only, no individual stranger data. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 180)
  const [scans, qrs, cases] = await Promise.all([
    db.scanEvent.findMany({ where: { qr: { ownerId: user.id }, createdAt: { gte: since } }, select: { createdAt: true, result: true } }),
    db.qrIdentity.findMany({ where: { ownerId: user.id }, select: { category: true, status: true, purpose: true, createdAt: true } }),
    db.recoveryCase.findMany({ where: { qr: { ownerId: user.id }, createdAt: { gte: since } }, select: { status: true, createdAt: true } }),
  ])

  const monthly: Array<{ month: string; scans: number }> = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const key = d.toISOString().slice(0, 7)
    monthly.push({ month: key, scans: scans.filter((s) => s.createdAt.toISOString().slice(0, 7) === key).length })
  }

  const byCategory: Record<string, number> = {}
  for (const q of qrs) byCategory[q.category] = (byCategory[q.category] || 0) + 1
  const byPurpose: Record<string, number> = {}
  for (const q of qrs) byPurpose[q.purpose] = (byPurpose[q.purpose] || 0) + 1

  const recovery = {
    total: cases.length,
    recovered: cases.filter((c) => c.status === 'RECOVERED').length,
    closed: cases.filter((c) => c.status === 'CLOSED').length,
    open: cases.filter((c) => !['RECOVERED', 'CLOSED', 'DISPUTED'].includes(c.status)).length,
  }

  return ok({ monthly, byCategory, byPurpose, recovery, totalScans: scans.length })
}
