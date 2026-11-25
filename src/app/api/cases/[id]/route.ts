import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { sha256, generateHandoverCode } from '@/lib/crypto'
import { notify } from '@/lib/notify'

/** Case detail - owner only. Timeline, messages, handover status. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const kase = await db.recoveryCase.findUnique({
    where: { id },
    include: {
      qr: { select: { id: true, ref: true, name: true, category: true, status: true } },
      foundReport: true,
      messages: { orderBy: { createdAt: 'asc' } },
      handovers: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!kase) return fail('Recovery case not found', 404)
  const qr = await db.qrIdentity.findUnique({ where: { id: kase.qrId }, select: { ownerId: true } })
  if (!qr || qr.ownerId !== user.id) return fail('Recovery case not found', 404)

  // Handover codes are hashed; expose only lifecycle state.
  const handover = kase.handovers[0]
    ? {
        id: kase.handovers[0].id,
        expiresAt: kase.handovers[0].expiresAt,
        attempts: kase.handovers[0].attempts,
        usedAt: kase.handovers[0].usedAt,
        active: !kase.handovers[0].usedAt && kase.handovers[0].expiresAt > new Date() && kase.handovers[0].attempts < 5,
      }
    : null

  return ok({ case: { ...kase, handovers: undefined }, handover })
}

const PATCH_SCHEMA = z.object({
  status: z.enum(['NEW', 'PENDING_REVIEW', 'OWNER_NOTIFIED', 'CONVERSATION_STARTED', 'RETURN_ARRANGED', 'AWAITING_HANDOVER', 'RECOVERED', 'CLOSED', 'DISPUTED']).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const kase = await db.recoveryCase.findUnique({ where: { id }, include: { qr: true } })
  if (!kase) return fail('Recovery case not found', 404)
  const qr = await db.qrIdentity.findUnique({ where: { id: kase.qrId }, select: { ownerId: true } })
  if (!qr || qr.ownerId !== user.id) return fail('Recovery case not found', 404)

  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error

  const timeline = JSON.parse(kase.timeline || '[]')
  if (parsed.data.status) {
    timeline.push({ at: new Date().toISOString(), event: 'STATUS_CHANGED', note: `Status moved to ${parsed.data.status}` })
  }
  const updated = await db.recoveryCase.update({
    where: { id: kase.id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      timeline: JSON.stringify(timeline),
    },
  })

  if (parsed.data.status === 'RECOVERED') {
    await db.item.updateMany({ where: { qrId: kase.qrId }, data: { state: 'RECOVERED', lostAt: null } })
    await notify({
      userId: user.id,
      type: 'ITEM_RECOVERED',
      title: 'Item recovered',
      body: `Recovery case ${kase.ref} is complete. "${kase.qr.name}" is back with you.`,
      link: 'lost-found',
    })
  }

  return ok({ case: updated })
}

const MESSAGE = z.object({ content: z.string().trim().min(1).max(1000) })

/** Owner replies in the case thread (finder side lives on the scan page). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const kase = await db.recoveryCase.findUnique({ where: { id }, include: { qr: true } })
  if (!kase) return fail('Recovery case not found', 404)
  const qr = await db.qrIdentity.findUnique({ where: { id: kase.qrId }, select: { ownerId: true } })
  if (!qr || qr.ownerId !== user.id) return fail('Recovery case not found', 404)

  const parsed = await parseBody(req, MESSAGE)
  if (parsed.error) return parsed.error

  const flagged = /https?:\/\/|bit\.ly|t\.me\/|wa\.me\/|whatsapp|\b\d{10}\b/i.test(parsed.data.content)
  const msg = await db.caseMessage.create({
    data: { caseId: kase.id, senderType: 'OWNER', content: parsed.data.content, flagged },
  })
  if (kase.status === 'NEW' || kase.status === 'OWNER_NOTIFIED') {
    await db.recoveryCase.update({ where: { id: kase.id }, data: { status: 'CONVERSATION_STARTED' } })
  }
  return ok({ message: msg, flagged }, 201)
}

const HANDOVER = z.object({
  action: z.enum(['generate', 'verify']),
  code: z.string().trim().max(10).optional(),
})

/** Single-use handover verification codes with expiry + attempt limits. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const kase = await db.recoveryCase.findUnique({ where: { id }, include: { qr: true } })
  if (!kase) return fail('Recovery case not found', 404)
  const qr = await db.qrIdentity.findUnique({ where: { id: kase.qrId }, select: { ownerId: true } })
  if (!qr || qr.ownerId !== user.id) return fail('Recovery case not found', 404)

  const parsed = await parseBody(req, HANDOVER)
  if (parsed.error) return parsed.error
  const { action, code } = parsed.data

  if (action === 'generate') {
    const plain = generateHandoverCode()
    await db.handoverCode.create({
      data: {
        caseId: kase.id,
        codeHash: sha256(plain),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24h
      },
    })
    const timeline = JSON.parse(kase.timeline || '[]')
    timeline.push({ at: new Date().toISOString(), event: 'HANDOVER_CODE', note: 'Owner generated a handover code' })
    await db.recoveryCase.update({ where: { id: kase.id }, data: { status: 'AWAITING_HANDOVER', timeline: JSON.stringify(timeline) } })
    // Code returned once over an authenticated owner channel; stored hashed only.
    return ok({ generated: true, code: plain, expiresInHours: 24 })
  }

  if (action === 'verify') {
    if (!code) return fail('Verification code required', 400)
    const latest = await db.handoverCode.findFirst({ where: { caseId: kase.id }, orderBy: { createdAt: 'desc' } })
    if (!latest) return fail('No handover code generated for this case', 400)
    if (latest.usedAt) return fail('This code has already been used', 400)
    if (latest.expiresAt < new Date()) return fail('This code has expired. Generate a new one.', 400)
    if (latest.attempts >= 5) return fail('Too many incorrect attempts. Generate a new code.', 429)

    if (sha256(code) !== latest.codeHash) {
      await db.handoverCode.update({ where: { id: latest.id }, data: { attempts: latest.attempts + 1 } })
      return fail(`Incorrect code. ${4 - latest.attempts} attempts remaining.`, 400)
    }
    await db.handoverCode.update({ where: { id: latest.id }, data: { usedAt: new Date() } })
    const timeline = JSON.parse(kase.timeline || '[]')
    timeline.push({ at: new Date().toISOString(), event: 'HANDOVER_VERIFIED', note: 'Handover code verified successfully' })
    await db.recoveryCase.update({ where: { id: kase.id }, data: { status: 'RECOVERED', timeline: JSON.stringify(timeline) } })
    await db.item.updateMany({ where: { qrId: kase.qrId }, data: { state: 'RECOVERED', lostAt: null } })
    await notify({ userId: user.id, type: 'ITEM_RECOVERED', title: 'Handover verified', body: `Handover for case ${kase.ref} was verified. Item marked recovered.`, link: 'lost-found' })
    return ok({ verified: true })
  }

  return fail('Unknown action', 400)
}
