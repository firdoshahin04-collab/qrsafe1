import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

/**
 * QR operations - admins see operational references and status only.
 * Private profile content, tokens and public fields are NEVER exposed here.
 */
export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.QRS_VIEW)
  if (error) return error

  const url = new URL(req.url)
  const q = url.searchParams.get('q')?.trim() || ''
  const status = url.searchParams.get('status') || ''
  const purpose = url.searchParams.get('purpose') || ''
  const page = Math.max(parseInt(url.searchParams.get('page') || '1'), 1)
  const per = Math.min(parseInt(url.searchParams.get('per') || '20'), 50)

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (purpose) where.purpose = purpose
  if (q) where.OR = [{ ref: { contains: q.toUpperCase() } }, { name: { contains: q } }]

  const [total, qrs] = await Promise.all([
    db.qrIdentity.count({ where }),
    db.qrIdentity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * per,
      take: per,
      // Operational fields only: no publicName/publicInstructions/photo/visibility.
      select: {
        id: true, ref: true, purpose: true, name: true, category: true, status: true,
        createdAt: true, updatedAt: true, lastScanAt: true,
        owner: { select: { email: true, name: true, status: true } },
        _count: { select: { scans: true, cases: true } },
      },
    }),
  ])
  return ok({ qrs, total, page, pages: Math.ceil(total / per) })
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  action: z.enum(['disable']),
  reason: z.string().trim().min(10, 'A detailed justification (10+ characters) is required to disable a QR'),
})

/** Disable a compromised identity - audited, policy-restricted. */
export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.QRS_OPERATE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error

  const qr = await db.qrIdentity.findUnique({ where: { id: parsed.data.id } })
  if (!qr) return fail('QR identity not found', 404)
  if (qr.status === 'REVOKED') return fail('QR identity already revoked', 400)

  await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'REVOKED', fieldVisibility: '{}' } })
  await db.qrStatusHistory.create({ data: { qrId: qr.id, fromStatus: qr.status, toStatus: 'REVOKED', actor: `admin:${admin.email}`, reason: parsed.data.reason } })

  await audit({
    actor: admin,
    action: 'QR_DISABLED',
    target: qr.ref,
    detail: { reason: parsed.data.reason, previousStatus: qr.status },
  })

  return ok({ disabled: true })
}
