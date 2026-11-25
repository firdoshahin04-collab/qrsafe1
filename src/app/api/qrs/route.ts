import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { sha256, generateToken, encrypt, randomRef } from '@/lib/crypto'
import { presetToVisibility } from '@/lib/public-profile'

const LIST_SELECT = {
  id: true, ref: true, purpose: true, name: true, category: true, status: true, theme: true, accent: true,
  publicName: true, publicInstructions: true, lastScanAt: true, createdAt: true, updatedAt: true,
  collectionId: true, photo: true, scheduledChange: true,
  collection: { select: { id: true, name: true } },
  item: { select: { id: true, state: true, name: true } },
} as const

/** GET /api/qrs - list owner's QR identities with search/filter. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const url = new URL(req.url)
  const search = url.searchParams.get('q')?.trim() || ''
  const status = url.searchParams.get('status') || ''
  const purpose = url.searchParams.get('purpose') || ''
  const collectionId = url.searchParams.get('collection') || ''
  const sort = url.searchParams.get('sort') || 'recent'

  const where: Record<string, unknown> = { ownerId: user.id }
  if (status) where.status = status
  if (purpose) where.purpose = purpose
  if (collectionId) where.collectionId = collectionId
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { publicName: { contains: search } },
      { ref: { contains: search.toUpperCase() } },
    ]
  }

  const orderBy =
    sort === 'name' ? { name: 'asc' as const } :
    sort === 'status' ? { status: 'asc' as const } :
    { createdAt: 'desc' as const }

  const qrs = await db.qrIdentity.findMany({ where, orderBy, select: LIST_SELECT })
  return ok({ qrs })
}

const CREATE_SCHEMA = z.object({
  purpose: z.enum(['LOST_ITEM', 'EMERGENCY', 'PERSONAL']),
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(1).max(40),
  publicName: z.string().trim().max(60).optional().or(z.literal('')),
  publicInstructions: z.string().trim().max(300).optional().or(z.literal('')),
  collectionId: z.string().optional().or(z.literal('')),
  preset: z.string().optional().default('standard'),
  theme: z.string().optional().default('minimal'),
  accent: z.string().optional().default('#12B8A6'),
  activate: z.boolean().optional().default(false),
})

/** POST /api/qrs - create a new QR identity with an opaque token. */
export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const parsed = await parseBody(req, CREATE_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data

  if (d.collectionId) {
    const col = await db.collection.findFirst({ where: { id: d.collectionId, ownerId: user.id } })
    if (!col) return fail('Collection not found', 404)
  }

  const rawToken = generateToken()
  const vis = presetToVisibility(d.preset)
  if (d.purpose === 'EMERGENCY') vis.publicName = true
  if (d.publicName) vis.publicName = true
  if (d.publicInstructions) vis.instructions = true

  const qr = await db.qrIdentity.create({
    data: {
      ownerId: user.id,
      ref: randomRef('QR'),
      purpose: d.purpose,
      name: d.name,
      category: d.category,
      publicName: d.publicName || null,
      publicInstructions: d.publicInstructions || null,
      collectionId: d.collectionId || null,
      status: d.activate ? 'ACTIVE' : 'AWAITING_ACTIVATION',
      tokenHash: sha256(rawToken),
      encToken: encrypt(rawToken),
      theme: d.theme,
      accent: d.accent,
      fieldVisibility: JSON.stringify(vis),
      contactActions: JSON.stringify({ secureMessage: true, foundReport: true }),
    },
    select: { ...LIST_SELECT, id: true },
  })

  await db.qrStatusHistory.create({
    data: { qrId: qr.id, toStatus: qr.status, actor: 'owner', reason: 'Identity created' },
  })
  await db.qrProfileVersion.create({
    data: { qrId: qr.id, version: 1, snapshot: JSON.stringify({ publicName: qr.publicName, publicInstructions: qr.publicInstructions, fieldVisibility: qr.fieldVisibility, theme: qr.theme, accent: qr.accent }), note: 'Initial version' },
  })

  return ok({ qr, rawToken }, 201)
}
