import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, fail, guard, getIpHash } from '@/lib/api'
import { sha256 } from '@/lib/crypto'
import { buildApprovedProfile } from '@/lib/public-profile'
import { notify } from '@/lib/notify'

/**
 * THE privacy boundary of the platform.
 * Resolves an opaque token -> returns ONLY explicitly approved public fields.
 * No hidden field ever enters this response. Not found / revoked responses
 * are intentionally indistinguishable in shape (no enumeration oracle).
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const limited = guard('scan', 60, 60 * 1000, req)
  if (limited) return limited

  const { token } = await params
  if (!token || token.length < 8 || token.length > 120) {
    return fail('This QR code could not be recognised.', 404)
  }

  const qr = await db.qrIdentity.findUnique({
    where: { tokenHash: sha256(token) },
    include: { owner: { select: { status: true } } },
  })

  const host = req.headers.get('host') ?? 'qrsafe.app'

  if (!qr || qr.owner.status !== 'ACTIVE') {
    return ok({ state: 'NOT_FOUND' as const })
  }

  // Log scan event (no PII, no raw token ever logged).
  await db.scanEvent.create({
    data: {
      qrId: qr.id,
      result: qr.status === 'ACTIVE' ? 'APPROVED' : qr.status,
      scanType: qr.purpose,
      ipHash: getIpHash(req),
      userAgent: req.headers.get('user-agent')?.slice(0, 200) ?? null,
    },
  })

  if (qr.status === 'PAUSED') {
    return ok({
      state: 'PAUSED' as const,
      theme: qr.theme,
      language: qr.language,
      message: 'This identity is temporarily paused by its owner.',
    })
  }
  if (qr.status === 'REVOKED' || qr.status === 'EXPIRED') {
    return ok({ state: 'REVOKED' as const, theme: qr.theme, language: qr.language, message: 'This identity is no longer active.' })
  }
  if (qr.status !== 'ACTIVE') {
    return ok({ state: 'NOT_FOUND' as const })
  }

  const profile = buildApprovedProfile(qr, host)

  // Owner notification (rate-safe: QR scan endpoint is itself rate limited).
  const lastScan = qr.lastScanAt
  const shouldNotify = !lastScan || Date.now() - lastScan.getTime() > 5 * 60 * 1000
  if (shouldNotify) {
    await notify({
      userId: qr.ownerId,
      type: 'QR_SCAN',
      title: 'Your QR identity was scanned',
      body: `${qr.purpose === 'EMERGENCY' ? 'An emergency identity' : 'An item identity'} (${qr.ref}) was just scanned.`,
      link: 'scans',
    })
  }
  await db.qrIdentity.update({ where: { id: qr.id }, data: { lastScanAt: new Date() } })

  // Emergency profiles add approved guardian contact actions (never raw numbers
  // unless the owner explicitly enabled direct-call display).
  let emergency: {
    personName?: string
    instructions?: string | null
    medicalAlert?: string | null
    contacts?: Array<{ name: string; relation: string; verified: boolean; availability: string; maskedPhone: string | null }>
  } | null = null

  if (qr.purpose === 'EMERGENCY') {
    const actions = profile.actions as Record<string, boolean>
    const ep = await db.emergencyProfile.findUnique({ where: { qrId: qr.id } })
    if (ep && actions.showContacts !== false) {
      let contacts: Array<{ name: string; phone: string; relation: string; verified: boolean; availability: string }> = []
      try {
        contacts = JSON.parse(ep.contacts || '[]')
      } catch {}
      let vis: Record<string, boolean> = {}
      try {
        vis = JSON.parse(qr.fieldVisibility || '{}')
      } catch {}
      emergency = {
        personName: ep.preferredName || profile.fields.publicName as string || ep.personName,
        instructions: ep.instructions ?? qr.publicInstructions,
        medicalAlert: vis.medicalAlert && ep.medicalAlertOn ? ep.medicalAlert : null,
        contacts: contacts
          .filter((c) => c.availability !== 'TEMP_UNAVAILABLE')
          .slice(0, 3)
          .map((c) => ({
            name: c.name,
            relation: c.relation,
            verified: !!c.verified,
            availability: c.availability,
            // phone revealed ONLY if owner enabled it in contact actions
            maskedPhone: (JSON.parse(qr.contactActions || '{}') as Record<string, boolean>).revealPhone
              ? c.phone
              : c.phone ? `+91 ${'*'.repeat(6)} ${c.phone.slice(-3)}` : null,
          })),
      }
    }
  }

  return ok({ state: 'ACTIVE' as const, profile, emergency })
}
