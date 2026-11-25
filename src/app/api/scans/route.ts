import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

/** Scan history across all of the owner's QRs. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const url = new URL(req.url)
  const qrId = url.searchParams.get('qrId') || ''
  const take = Math.min(parseInt(url.searchParams.get('take') || '50'), 100)

  const scans = await db.scanEvent.findMany({
    where: { qr: { ownerId: user.id }, ...(qrId ? { qrId } : {}) },
    orderBy: { createdAt: 'desc' },
    take,
    include: { qr: { select: { name: true, ref: true, purpose: true, category: true } } },
  })

  // Privacy-preserving monthly aggregate (Feature 34).
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 180)
  const all = await db.scanEvent.findMany({
    where: { qr: { ownerId: user.id }, createdAt: { gte: since } },
    select: { createdAt: true, result: true },
  })
  const monthly: Record<string, number> = {}
  for (const s of all) {
    const key = s.createdAt.toISOString().slice(0, 7)
    monthly[key] = (monthly[key] || 0) + 1
  }

  return ok({ scans, monthlyAggregate: monthly, totalScans: all.length })
}
