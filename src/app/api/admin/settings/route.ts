import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.SETTINGS_VIEW)
  if (error) return error
  const settings = await db.systemSetting.findMany()
  return ok({ settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) })
}

const PATCH_SCHEMA = z.object({
  settings: z.record(z.string(), z.string().max(500)).refine((s) => Object.keys(s).length <= 20, 'Too many settings'),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.SETTINGS_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error

  for (const [key, value] of Object.entries(parsed.data.settings)) {
    await db.systemSetting.upsert({ where: { key }, update: { value }, create: { key, value } })
  }
  await audit({ actor: admin, action: 'SETTINGS_UPDATED', detail: { keys: Object.keys(parsed.data.settings) } })
  const settings = await db.systemSetting.findMany()
  return ok({ settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) })
}
