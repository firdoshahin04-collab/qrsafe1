import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { verifyAuditChain } from '@/lib/audit'

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.AUDIT_VIEW)
  if (error) return error

  const url = new URL(req.url)
  const q = url.searchParams.get('q')?.trim() || ''
  const action = url.searchParams.get('action') || ''
  const page = Math.max(parseInt(url.searchParams.get('page') || '1'), 1)
  const per = Math.min(parseInt(url.searchParams.get('per') || '25'), 50)

  const where: Record<string, unknown> = {}
  if (action) where.action = action
  if (q) where.OR = [{ actorName: { contains: q } }, { target: { contains: q } }, { action: { contains: q.toUpperCase() } }]

  const [total, logs, chain, distinctActions] = await Promise.all([
    db.adminAuditLog.count({ where }),
    db.adminAuditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * per, take: per }),
    verifyAuditChain(),
    db.adminAuditLog.findMany({ distinct: ['action'], select: { action: true } }),
  ])

  return ok({ logs, total, page, pages: Math.ceil(total / per), chain, actions: distinctActions.map((a) => a.action) })
}
