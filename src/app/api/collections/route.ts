import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const collections = await db.collection.findMany({
    where: { ownerId: user.id },
    orderBy: { sort: 'asc' },
    include: { qrs: { select: { id: true } } },
  })
  return ok({ collections: collections.map((c) => ({ ...c, qrCount: c.qrs.length, qrs: undefined })) })
}

const CREATE = z.object({ name: z.string().trim().min(1).max(40), icon: z.string().max(30).optional() })

export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const count = await db.collection.count({ where: { ownerId: user.id } })
  const collection = await db.collection.create({
    data: { ownerId: user.id, name: parsed.data.name, icon: parsed.data.icon || 'folder', sort: count },
  })
  return ok({ collection }, 201)
}

const PATCH_SCHEMA = z.object({ id: z.string(), name: z.string().trim().min(1).max(40).optional(), icon: z.string().max(30).optional(), sort: z.number().int().optional() })

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const col = await db.collection.findUnique({ where: { id: parsed.data.id } })
  if (!col || col.ownerId !== user.id) return fail('Collection not found', 404)
  const updated = await db.collection.update({
    where: { id: col.id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.icon ? { icon: parsed.data.icon } : {}),
      ...(parsed.data.sort !== undefined ? { sort: parsed.data.sort } : {}),
    },
  })
  return ok({ collection: updated })
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing collection id', 400)
  const col = await db.collection.findUnique({ where: { id } })
  if (!col || col.ownerId !== user.id) return fail('Collection not found', 404)
  await db.collection.delete({ where: { id } })
  return ok({ deleted: true })
}
