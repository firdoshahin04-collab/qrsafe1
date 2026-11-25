import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { sha256, generateToken, generateTotpSecret, encrypt } from '@/lib/crypto'

/** Feature 30: scoped API keys. Secrets are shown exactly once, stored hashed. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const keys = await db.apiKey.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, prefix: true, scopes: true, lastUsedAt: true, expiresAt: true, revokedAt: true, createdAt: true },
  })
  return ok({ keys })
}

const CREATE = z.object({
  name: z.string().trim().min(2).max(60),
  scopes: z.array(z.string()).max(10).optional().default([]),
  expiresInDays: z.number().int().min(1).max(365).optional().default(90),
})

export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const raw = `sk_${generateToken(24)}`
  const key = await db.apiKey.create({
    data: {
      ownerId: user.id,
      name: parsed.data.name,
      prefix: raw.slice(0, 10),
      keyHash: sha256(raw),
      scopes: JSON.stringify(parsed.data.scopes),
      expiresAt: new Date(Date.now() + parsed.data.expiresInDays * 24 * 3600 * 1000),
    },
  })
  return ok({ key: { id: key.id, name: key.name, prefix: key.prefix, scopes: key.scopes, expiresAt: key.expiresAt }, secret: raw }, 201)
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing id', 400)
  const key = await db.apiKey.findUnique({ where: { id } })
  if (!key || key.ownerId !== user.id) return fail('Key not found', 404)
  await db.apiKey.update({ where: { id: key.id }, data: { revokedAt: new Date() } })
  return ok({ revoked: true })
}

void encrypt
void generateTotpSecret
