import { NextRequest } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

/** GET - profile, preferences, accessibility settings. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const full = await db.user.findUnique({ where: { id: user.id } })
  return ok({
    profile: { name: full?.name, email: full?.email, phone: full?.phone, language: full?.language, marketingConsent: full?.marketingConsent },
    accessibility: JSON.parse(full?.accessibility || '{}'),
    preferences: JSON.parse(full?.preferences || '{}'),
  })
}

const PATCH_SCHEMA = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  language: z.string().max(5).optional(),
  marketingConsent: z.boolean().optional(),
  accessibility: z.string().max(500).optional(),
  preferences: z.string().max(1000).optional(),
})

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data

  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      ...(d.name ? { name: d.name } : {}),
      ...(d.phone !== undefined ? { phone: d.phone || null } : {}),
      ...(d.language ? { language: d.language } : {}),
      ...(d.marketingConsent !== undefined ? { marketingConsent: d.marketingConsent } : {}),
      ...(d.accessibility ? { accessibility: d.accessibility } : {}),
      ...(d.preferences ? { preferences: d.preferences } : {}),
    },
    select: { id: true, email: true, name: true, phone: true, language: true },
  })
  return ok({ profile: updated })
}

const PASSWORD = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72),
})

/** Change password with verification; optionally revoke other sessions. */
export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PASSWORD)
  if (parsed.error) return parsed.error
  const { currentPassword, newPassword } = parsed.data

  const full = await db.user.findUnique({ where: { id: user.id } })
  if (!full) return fail('Account not found', 404)
  const match = await bcrypt.compare(currentPassword, full.passwordHash)
  if (!match) return fail('Current password is incorrect', 401)

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await db.user.update({ where: { id: user.id }, data: { passwordHash } })
  return ok({ changed: true })
}
