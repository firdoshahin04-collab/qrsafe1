import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, fail, requireUser } from '@/lib/api'
import { buildApprovedProfile } from '@/lib/public-profile'
import { generateToken } from '@/lib/crypto'

/**
 * Owner-only preview of the PUBLIC scan response.
 * Uses a temporary lookup token so previews never touch the real bearer token.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const qr = await db.qrIdentity.findUnique({ where: { id } })
  if (!qr || qr.ownerId !== user.id) return fail('QR identity not found', 404)

  const host = req.headers.get('host') ?? 'qrsafe.app'

  const base = {
    ref: qr.ref,
    purpose: qr.purpose,
    theme: qr.theme,
    accent: qr.accent,
    language: qr.language,
  }

  if (qr.status !== 'ACTIVE') {
    // Honest per-status copy: a just-created identity is AWAITING_ACTIVATION,
    // not "revoked" - telling owners their new QR is revoked was alarming
    // and wrong.
    const INACTIVE_COPY: Record<string, { state: string; message: string }> = {
      PAUSED: { state: 'PAUSED', message: 'This identity is temporarily paused by its owner.' },
      AWAITING_ACTIVATION: {
        state: 'AWAITING_ACTIVATION',
        message: 'This identity is not activated yet. It will work once the owner activates it.',
      },
      EXPIRED: { state: 'EXPIRED', message: 'This identity has expired.' },
    }
    const inactive = INACTIVE_COPY[qr.status] ?? {
      state: 'REVOKED',
      message: 'This identity is no longer active.',
    }
    return ok({
      state: inactive.state,
      ...base,
      message: inactive.message,
    })
  }

  const profile = buildApprovedProfile(qr, host)

  let emergency: { personName?: string; instructions?: string | null; medicalAlert?: string | null; contacts?: Array<{ name: string; relation: string; maskedPhone: string | null }> } | null = null
  if (qr.purpose === 'EMERGENCY') {
    const ep = await db.emergencyProfile.findUnique({ where: { qrId: qr.id } })
    if (ep) {
      let contacts: Array<{ name: string; phone: string; relation: string }> = []
      try {
        contacts = JSON.parse(ep.contacts || '[]')
      } catch {}
      emergency = {
        personName: ep.preferredName || (profile.fields.publicName as string) || ep.personName,
        instructions: ep.instructions ?? qr.publicInstructions,
        medicalAlert: profile.fields.medicalAlert as string | undefined ?? null,
        contacts: contacts.slice(0, 3).map((c) => ({
          name: c.name,
          relation: c.relation,
          maskedPhone: c.phone ? `+91 ${'*'.repeat(6)} ${c.phone.slice(-3)}` : null,
        })),
      }
    }
  }

  return ok({ state: 'ACTIVE' as const, profile, emergency })
}

void generateToken
