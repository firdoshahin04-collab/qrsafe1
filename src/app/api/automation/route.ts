import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

/** Feature 32: Visual automation builder - WHEN event / IF condition / THEN action. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const rules = await db.automationRule.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: 'desc' } })
  return ok({ rules })
}

const CREATE = z.object({
  name: z.string().trim().min(2).max(60),
  whenEvent: z.enum(['ITEM_LOST', 'ITEM_RECOVERED', 'QR_SCAN', 'FOUND_REPORT', 'QR_PAUSED']),
  action: z.enum(['SET_STATE', 'NOTIFY', 'MOVE_COLLECTION']),
  actionArg: z.string().max(300).optional().or(z.literal('')),
  condition: z.string().max(300).optional().or(z.literal('')),
})

export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const rule = await db.automationRule.create({
    data: { ownerId: user.id, name: parsed.data.name, whenEvent: parsed.data.whenEvent, action: parsed.data.action, actionArg: parsed.data.actionArg || null, condition: parsed.data.condition || null },
  })
  return ok({ rule }, 201)
}

const PATCH_SCHEMA = z.object({ id: z.string(), active: z.boolean().optional() })

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const rule = await db.automationRule.findUnique({ where: { id: parsed.data.id } })
  if (!rule || rule.ownerId !== user.id) return fail('Rule not found', 404)
  const updated = await db.automationRule.update({ where: { id: rule.id }, data: { ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}) } })
  return ok({ rule: updated })
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing id', 400)
  const rule = await db.automationRule.findUnique({ where: { id } })
  if (!rule || rule.ownerId !== user.id) return fail('Rule not found', 404)
  await db.automationRule.delete({ where: { id } })
  return ok({ deleted: true })
}
