import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard } from '@/lib/api'
import { sha256, randomRef } from '@/lib/crypto'
import { notify } from '@/lib/notify'

const schema = z.object({
  token: z.string().min(8).max(120),
  message: z.string().trim().min(1, 'Message cannot be empty').max(1000),
})

/**
 * Secure, privacy-preserving owner-finder relay.
 * The finder never sees the owner's contact details; the owner sees only
 * messages relayed through the case thread. Rate limited + flagged for abuse.
 */
export async function POST(req: NextRequest) {
  const limited = guard('finder-msg', 15, 10 * 60 * 1000, req)
  if (limited) return limited

  const parsed = await parseBody(req, schema)
  if (parsed.error) return parsed.error
  const { token, message } = parsed.data

  const qr = await db.qrIdentity.findUnique({ where: { tokenHash: sha256(token) }, include: { owner: true } })
  if (!qr || qr.status !== 'ACTIVE' || qr.owner.status !== 'ACTIVE') {
    return fail('This QR code could not be recognised.', 404)
  }

  let actions: Record<string, boolean> = {}
  try {
    actions = JSON.parse(qr.contactActions || '{}')
  } catch {}
  if (actions.secureMessage === false) {
    return fail('Secure messaging is disabled for this identity.', 403)
  }

  // Simple spam heuristic - flag suspicious content for review.
  const flagged = /https?:\/\/|bit\.ly|t\.me\/|wa\.me\/|whatsapp|\b\d{10}\b/i.test(message)

  // Find or create the conversation case for this QR (open state).
  let kase = await db.recoveryCase.findFirst({
    where: { qrId: qr.id, status: { in: ['NEW', 'PENDING_REVIEW', 'OWNER_NOTIFIED', 'CONVERSATION_STARTED', 'RETURN_ARRANGED', 'AWAITING_HANDOVER'] } },
    orderBy: { createdAt: 'desc' },
  })
  if (!kase) {
    kase = await db.recoveryCase.create({
      data: {
        ref: randomRef('CASE'),
        qrId: qr.id,
        status: 'CONVERSATION_STARTED',
        timeline: JSON.stringify([{ at: new Date().toISOString(), event: 'CONVERSATION_STARTED', note: 'Finder initiated secure contact' }]),
      },
    })
  }

  await db.caseMessage.create({ data: { caseId: kase.id, senderType: 'FINDER', content: message, flagged } })

  await notify({
    userId: qr.ownerId,
    type: 'FINDER_MESSAGE',
    title: 'New message from finder',
    body: `A finder sent you a secure message about ${qr.name} (${qr.ref}).`,
    link: 'messages',
  })

  return ok({ sent: true })
}
