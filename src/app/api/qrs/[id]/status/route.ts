import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { sha256, generateToken, encrypt } from '@/lib/crypto'

const schema = z.object({
  action: z.enum(['activate', 'pause', 'resume', 'revoke', 'rotate', 'expire']),
  reason: z.string().max(200).optional(),
})

/**
 * QR lifecycle actions. Revocation is permanent: the token stops resolving
 * forever and the profile can never be displayed again from the old code.
 * Token rotation invalidates the old bearer token and issues a new one
 * (owner must reprint/relink).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error: authError } = await requireUser(req)
  if (authError) return authError
  const id = (await params).id
  const qr = await db.qrIdentity.findUnique({ where: { id } })
  if (!qr || qr.ownerId !== user.id) return fail('QR identity not found', 404)

  const parsed = await parseBody(req, schema)
  if (parsed.error) return parsed.error
  const { action, reason } = parsed.data

  if (action === 'revoke' && qr.status === 'REVOKED') return fail('This identity is already revoked', 400)
  if (action === 'activate' && qr.status === 'REVOKED') {
    return fail('A revoked identity cannot be re-activated. Create a new identity instead.', 400)
  }

  let newToken: string | null = null
  const now = new Date()

  switch (action) {
    case 'activate':
    case 'resume': {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'ACTIVE' } })
      break
    }
    case 'pause': {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'PAUSED' } })
      break
    }
    case 'expire': {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'EXPIRED' } })
      break
    }
    case 'revoke': {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'REVOKED', fieldVisibility: '{}' } })
      break
    }
    case 'rotate': {
      if (qr.status === 'REVOKED') return fail('Cannot rotate a revoked identity', 400)
      newToken = generateToken()
      await db.qrIdentity.update({
        where: { id: qr.id },
        data: { tokenHash: sha256(newToken), encToken: encrypt(newToken) },
      })
      break
    }
  }

  await db.qrStatusHistory.create({
    data: {
      qrId: qr.id,
      fromStatus: qr.status,
      toStatus: action === 'rotate' ? qr.status : action === 'activate' || action === 'resume' ? 'ACTIVE' : action === 'pause' ? 'PAUSED' : action === 'expire' ? 'EXPIRED' : 'REVOKED',
      actor: 'owner',
      reason: reason || null,
    },
  })

  return ok({ success: true, newToken, action })
}
