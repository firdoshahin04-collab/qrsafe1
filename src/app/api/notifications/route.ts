import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const url = new URL(req.url)
  const unreadOnly = url.searchParams.get('unread') === '1'
  const type = url.searchParams.get('type') || ''
  const take = Math.min(parseInt(url.searchParams.get('take') || '50'), 100)

  const notifications = await db.notification.findMany({
    where: { userId: user.id, ...(unreadOnly ? { read: false } : {}), ...(type ? { type } : {}) },
    orderBy: { createdAt: 'desc' },
    take,
  })
  const unread = await db.notification.count({ where: { userId: user.id, read: false } })
  return ok({ notifications, unread })
}

const PATCH_SCHEMA = z.object({ id: z.string().optional(), all: z.boolean().optional(), read: z.boolean().optional() })

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return ok({ updated: 0 })
  }
  const parsed = PATCH_SCHEMA.safeParse(body)
  if (!parsed.success) return ok({ updated: 0 })
  const { id, all, read = true } = parsed.data
  const result = all
    ? await db.notification.updateMany({ where: { userId: user.id, read: false }, data: { read } })
    : id
      ? await db.notification.updateMany({ where: { id, userId: user.id }, data: { read } })
      : { count: 0 }
  return ok({ updated: result.count })
}
