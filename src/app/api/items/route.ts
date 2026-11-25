import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { notify } from '@/lib/notify'

export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const items = await db.item.findMany({
    where: { ownerId: user.id },
    orderBy: { updatedAt: 'desc' },
    include: { qr: { select: { id: true, ref: true, name: true, status: true, purpose: true } }, transfers: { orderBy: { createdAt: 'desc' } } },
  })
  return ok({ items })
}

const CREATE = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(1).max(40),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  qrId: z.string().optional().or(z.literal('')),
  serialNumber: z.string().trim().max(80).optional().or(z.literal('')),
  internalRef: z.string().trim().max(80).optional().or(z.literal('')),
  color: z.string().trim().max(40).optional().or(z.literal('')),
  model: z.string().trim().max(80).optional().or(z.literal('')),
  purchaseDate: z.string().optional().or(z.literal('')),
  warrantyExpiry: z.string().optional().or(z.literal('')),
  warrantyProvider: z.string().trim().max(80).optional().or(z.literal('')),
  maintenanceDue: z.string().optional().or(z.literal('')),
  photo: z.string().max(300_000).optional().or(z.literal('')),
})

export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const d = parsed.data

  if (d.qrId) {
    const qr = await db.qrIdentity.findUnique({ where: { id: d.qrId } })
    if (!qr || qr.ownerId !== user.id) return fail('QR identity not found', 404)
    const existing = await db.item.findUnique({ where: { qrId: d.qrId } })
    if (existing) return fail('This QR identity is already linked to an item', 409)
  }

  // Duplicate detection (Feature 06) - same serial/ref within the account.
  let duplicateWarning: string | null = null
  if (d.serialNumber || d.internalRef) {
    const dup = await db.item.findFirst({
      where: {
        ownerId: user.id,
        OR: [
          ...(d.serialNumber ? [{ serialNumber: d.serialNumber }] : []),
          ...(d.internalRef ? [{ internalRef: d.internalRef }] : []),
        ],
      },
      select: { name: true },
    })
    if (dup) duplicateWarning = `Possible duplicate: an item named "${dup.name}" shares this serial/reference.`
  }

  const item = await db.item.create({
    data: {
      ownerId: user.id,
      name: d.name,
      category: d.category,
      description: d.description || null,
      qrId: d.qrId || null,
      serialNumber: d.serialNumber || null,
      internalRef: d.internalRef || null,
      color: d.color || null,
      model: d.model || null,
      purchaseDate: d.purchaseDate ? new Date(d.purchaseDate) : null,
      warrantyExpiry: d.warrantyExpiry ? new Date(d.warrantyExpiry) : null,
      warrantyProvider: d.warrantyProvider || null,
      maintenanceDue: d.maintenanceDue ? new Date(d.maintenanceDue) : null,
      photo: d.photo || null,
    },
    include: { qr: { select: { id: true, ref: true, name: true, status: true } } },
  })
  return ok({ item, duplicateWarning }, 201)
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(80).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  state: z.enum(['IN_USE', 'STORED', 'LOST', 'RECOVERED', 'SOLD', 'GIFTED', 'DONATED', 'RETIRED']).optional(),
  serialNumber: z.string().trim().max(80).optional().or(z.literal('')),
  internalRef: z.string().trim().max(80).optional().or(z.literal('')),
  color: z.string().trim().max(40).optional().or(z.literal('')),
  model: z.string().trim().max(80).optional().or(z.literal('')),
  purchaseDate: z.string().optional().or(z.literal('')),
  warrantyExpiry: z.string().optional().or(z.literal('')),
  warrantyProvider: z.string().trim().max(80).optional().or(z.literal('')),
  maintenanceDue: z.string().optional().or(z.literal('')),
  maintenanceNote: z.string().trim().max(300).optional().or(z.literal('')),
  qrId: z.string().optional().or(z.literal('')),
})

/** PATCH item - includes the full item lifecycle (Feature 23). */
export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data
  const item = await db.item.findUnique({ where: { id: d.id }, include: { qr: true } })
  if (!item || item.ownerId !== user.id) return fail('Item not found', 404)

  const data: Record<string, unknown> = {}
  for (const k of ['name', 'category', 'serialNumber', 'internalRef', 'color', 'model', 'warrantyProvider', 'maintenanceNote'] as const) {
    if (d[k] !== undefined) data[k] = d[k] || null
  }
  if (d.description !== undefined) data.description = d.description || null
  for (const k of ['purchaseDate', 'warrantyExpiry', 'maintenanceDue'] as const) {
    if (d[k] !== undefined) data[k] = d[k] ? new Date(d[k] as string) : null
  }
  if (d.qrId !== undefined) data.qrId = d.qrId || null
  if (d.state) {
    data.state = d.state
    if (d.state === 'LOST') data.lostAt = new Date()
    if (d.state === 'RECOVERED') data.lostAt = null
  }

  const updated = await db.item.update({ where: { id: item.id }, data, include: { qr: { select: { id: true, ref: true, name: true, status: true } } } })

  // Lifecycle-aware notifications + automation hooks.
  if (d.state === 'LOST') {
    await notify({ userId: user.id, type: 'ITEM_LOST', title: 'Item marked lost', body: `"${item.name}" was marked as lost. Finders can now report it if they scan its QR.`, link: 'lost-found' })
  }
  if (d.state === 'RECOVERED') {
    await notify({ userId: user.id, type: 'ITEM_RECOVERED', title: 'Item recovered', body: `Great news - "${item.name}" is marked as recovered.`, link: 'lost-found' })
  }
  // Suggest identity workflow for sold/gifted items (Feature 23/24).
  let suggestion: string | null = null
  if (d.state === 'SOLD' || d.state === 'GIFTED') {
    suggestion = 'Since this item changed hands, revoke its QR identity (or transfer it) so the new holder cannot be contacted as you.'
  }

  return ok({ item: updated, suggestion })
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing item id', 400)
  const item = await db.item.findUnique({ where: { id } })
  if (!item || item.ownerId !== user.id) return fail('Item not found', 404)
  await db.item.delete({ where: { id } })
  return ok({ deleted: true })
}
