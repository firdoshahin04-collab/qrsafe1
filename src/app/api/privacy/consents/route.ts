import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

/** Consent history + privacy audit trail (Feature: Privacy Center). */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const [consents, publicFields, hiddenFields] = await Promise.all([
    db.consentRecord.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 }),
    db.qrIdentity.count({ where: { ownerId: user.id, status: 'ACTIVE' } }),
    db.qrIdentity.count({ where: { ownerId: user.id } }),
  ])

  // summarize per-QR public exposure honestly
  const qrs = await db.qrIdentity.findMany({
    where: { ownerId: user.id },
    select: { ref: true, name: true, status: true, fieldVisibility: true, medicalAlertOn: true },
  })
  const exposure = qrs.map((q) => {
    let vis: Record<string, boolean> = {}
    try {
      vis = JSON.parse(q.fieldVisibility || '{}')
    } catch {}
    return {
      ref: q.ref,
      name: q.name,
      status: q.status,
      publicFields: Object.entries(vis).filter(([, v]) => v).map(([k]) => k),
      medicalPublic: !!q.medicalAlertOn,
    }
  })

  return ok({ consents, exposure, activeQrs: publicFields, totalQrs: hiddenFields })
}
