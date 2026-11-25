import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { encrypt, generateToken, sha256 } from '@/lib/crypto'

/** Feature 31: signed webhooks. Secret stored encrypted; delivery simulated + queued. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const hooks = await db.webhookEndpoint.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: 'desc' } })
  return ok({
    hooks: hooks.map((h) => ({ id: h.id, url: h.url, events: JSON.parse(h.events || '[]'), active: h.active, createdAt: h.createdAt })),
  })
}

const CREATE = z.object({
  url: z.string().trim().url('Enter a valid https URL').refine((u) => u.startsWith('https://'), 'Only https endpoints allowed'),
  events: z.array(z.enum(['qr.created', 'qr.activated', 'qr.paused', 'qr.revoked', 'item.lost', 'case.updated'])).min(1),
})

export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const secret = `whsec_${generateToken(20)}`
  const hook = await db.webhookEndpoint.create({
    data: {
      ownerId: user.id,
      url: parsed.data.url,
      secretEnc: encrypt(secret),
      events: JSON.stringify(parsed.data.events),
    },
  })
  return ok({ hook: { id: hook.id, url: hook.url, events: parsed.data.events, active: hook.active }, signingSecret: secret }, 201)
}

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  let body: { id?: string; active?: boolean } = {}
  try {
    body = await req.json()
  } catch {
    return fail('Invalid body', 400)
  }
  if (!body.id) return fail('Missing id', 400)
  const hook = await db.webhookEndpoint.findUnique({ where: { id: body.id } })
  if (!hook || hook.ownerId !== user.id) return fail('Webhook not found', 404)
  const updated = await db.webhookEndpoint.update({ where: { id: hook.id }, data: { ...(body.active !== undefined ? { active: body.active } : {}) } })
  return ok({ hook: { id: updated.id, active: updated.active } })
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing id', 400)
  const hook = await db.webhookEndpoint.findUnique({ where: { id } })
  if (!hook || hook.ownerId !== user.id) return fail('Webhook not found', 404)
  await db.webhookEndpoint.delete({ where: { id } })
  return ok({ deleted: true })
}

void sha256
