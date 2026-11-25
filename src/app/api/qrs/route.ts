import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { sha256, generateToken, encrypt, randomRef } from '@/lib/crypto'
import { presetToVisibility } from '@/lib/public-profile'
import { getPurpose, buildInitialVisibility } from '@/lib/purposes'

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

const CONTACT_SCHEMA = z.object({
  name: z.string().trim().min(1, 'Contact name required').max(60),
  phone: z.string().trim().min(5, 'Contact phone required').max(24),
  relation: z.string().trim().max(40).optional().default(''),
})

const CREATE_SCHEMA = z.object({
  purpose: z.enum(['LOST_ITEM', 'LUGGAGE', 'PET', 'VEHICLE', 'EMERGENCY', 'PERSONAL']),
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(1).max(40),
  publicName: z.string().trim().max(60).optional().or(z.literal('')),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  publicInstructions: z.string().trim().max(300).optional().or(z.literal('')),
  medicalAlert: z.string().trim().max(200).optional().or(z.literal('')),
  language: z.string().trim().max(5).optional(),
  collectionId: z.string().optional().or(z.literal('')),
  /** Detailed per-purpose public fields, already section-keyed by the wizard. */
  publicMeta: z.record(z.string(), z.string().max(400)).optional().default({}),
  /** Emergency profiles: tap-to-call guardian contacts. */
  contacts: z.array(CONTACT_SCHEMA).max(5).optional(),
  preset: z.string().optional().default('balanced'),
  theme: z.string().optional().default('minimal'),
  accent: z.string().optional().default('#12B8A6'),
  activate: z.boolean().optional().default(false),
})

/** Legacy preset ids -> new rule ids for visibility defaults. */
const PRESET_ALIASES: Record<string, string> = {
  max_privacy: 'minimal',
  standard: 'balanced',
  family: 'balanced',
  emergency: 'emergency',
  minimal: 'minimal',
  balanced: 'balanced',
  open: 'open',
  custom: 'balanced',
}

const RELATION_MAP: Record<string, string> = {
  Myself: 'SELF',
  Spouse: 'ADULT',
  Son: 'CHILD',
  Daughter: 'CHILD',
  Father: 'ELDER',
  Mother: 'ELDER',
  'Other family': 'ADULT',
}

/** POST /api/qrs - create a new QR identity with an opaque token. */
export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const parsed = await parseBody(req, CREATE_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data

  const purpose = getPurpose(d.purpose)
  if (!purpose) return fail('Unknown purpose', 422)

  if (d.collectionId) {
    const col = await db.collection.findFirst({ where: { id: d.collectionId, ownerId: user.id } })
    if (!col) return fail('Collection not found', 404)
  }

  // Only registry-known keys may enter publicMeta.
  const allowedKeys = new Set(purpose.fields.map((f) => f.key))
  const meta: Record<string, string> = {}
  for (const [k, v] of Object.entries(d.publicMeta)) {
    if (allowedKeys.has(k) && v && v.trim()) meta[k] = v.trim().slice(0, 400)
  }

  const publicName = d.publicName || null
  const description = d.description || null
  const instructions = d.publicInstructions || null
  const medicalAlert = d.purpose === 'EMERGENCY' && d.medicalAlert ? d.medicalAlert : null

  const vis = {
    ...presetToVisibility(PRESET_ALIASES[d.preset] ?? 'balanced'),
    ...buildInitialVisibility(d.purpose, PRESET_ALIASES[d.preset] ?? d.preset, {
      publicName,
      description,
      instructions,
      photo: null,
      medicalAlert,
      custom: meta,
    }),
  }

  const rawToken = generateToken()
  const contactActions: Record<string, boolean> = {
    secureMessage: true,
    foundReport: d.purpose !== 'PERSONAL' && d.purpose !== 'EMERGENCY',
    revealPhone: false,
    showContacts: d.purpose === 'EMERGENCY',
  }

  const qr = await db.qrIdentity.create({
    data: {
      ownerId: user.id,
      ref: randomRef('QR'),
      purpose: d.purpose,
      name: d.name,
      category: d.category,
      publicName,
      description,
      publicInstructions: instructions,
      publicMeta: JSON.stringify(meta),
      medicalAlert,
      medicalAlertOn: !!medicalAlert,
      collectionId: d.collectionId || null,
      status: d.activate ? 'ACTIVE' : 'AWAITING_ACTIVATION',
      tokenHash: sha256(rawToken),
      encToken: encrypt(rawToken),
      theme: d.theme || purpose.defaultTheme,
      accent: d.accent || purpose.defaultAccent,
      language: d.language || 'en',
      fieldVisibility: JSON.stringify(vis),
      contactActions: JSON.stringify(contactActions),
    },
    select: { ...LIST_SELECT, id: true },
  })

  await db.qrStatusHistory.create({
    data: { qrId: qr.id, toStatus: qr.status, actor: 'owner', reason: 'Identity created' },
  })
  await db.qrProfileVersion.create({
    data: {
      qrId: qr.id, version: 1,
      snapshot: JSON.stringify({ publicName: qr.publicName, publicInstructions: qr.publicInstructions, publicMeta: qr.publicMeta, fieldVisibility: qr.fieldVisibility, contactActions: qr.contactActions, theme: qr.theme, accent: qr.accent }),
      note: 'Initial version',
    },
  })

  // Purpose-specific companion records.
  if (d.purpose === 'EMERGENCY') {
    await db.emergencyProfile.create({
      data: {
        ownerId: user.id,
        qrId: qr.id,
        personName: publicName || d.name,
        relation: RELATION_MAP[d.category] || 'SELF',
        instructions: instructions,
        medicalAlert,
        medicalAlertOn: !!medicalAlert,
        contacts: JSON.stringify(
          (d.contacts ?? []).map((c) => ({
            name: c.name,
            phone: c.phone,
            relation: c.relation || 'Family',
            verified: false,
            availability: 'AVAILABLE',
          })),
        ),
      },
    })
  }

  if (['LOST_ITEM', 'LUGGAGE', 'PET', 'VEHICLE'].includes(d.purpose)) {
    await db.item.create({
      data: {
        ownerId: user.id,
        qrId: qr.id,
        name: publicName || d.name,
        category: d.category,
        description: description,
        state: 'IN_USE',
      },
    })
  }

  return ok({ qr, rawToken }, 201)
}
