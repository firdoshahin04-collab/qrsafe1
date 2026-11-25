import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

/** Security events + abuse reports (Security Reviewer role). */
export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.SECURITY_VIEW)
  if (error) return error

  const [events, abuse, fails] = await Promise.all([
    db.securityEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    db.abuseReport.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    db.securityEvent.findMany({ where: { category: { in: ['AUTH_FAIL', 'ADMIN_FAIL', 'RATE_LIMIT'] }, createdAt: { gte: new Date(Date.now() - 7 * 86400000) } }, select: { category: true } }),
  ])

  const byCategory: Record<string, number> = {}
  for (const f of fails) byCategory[f.category] = (byCategory[f.category] || 0) + 1

  return ok({ events, abuse, weeklyFails: byCategory })
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  type: z.enum(['abuse']),
  status: z.enum(['OPEN', 'REVIEWED', 'ACTION_TAKEN', 'DISMISSED']),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.ABUSE_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  if (parsed.data.type !== 'abuse') return fail('Unknown target', 400)
  const report = await db.abuseReport.findUnique({ where: { id: parsed.data.id } })
  if (!report) return fail('Abuse report not found', 404)
  await db.abuseReport.update({ where: { id: report.id }, data: { status: parsed.data.status } })
  await audit({ actor: admin, action: 'ABUSE_REPORT_UPDATED', target: report.id, detail: { status: parsed.data.status } })
  return ok({ updated: true })
}
