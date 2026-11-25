import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { sha256, generateToken, encrypt } from '@/lib/crypto'

/** Ownership guard - resource-level authorization for every QR operation. */
export async function ownedQr(req: NextRequest, id: string) {
  const { user, error } = await requireUser(req)
  if (error) return { error }
  const qr = await db.qrIdentity.findUnique({ where: { id } })
  if (!qr || qr.ownerId !== user.id) return { error: fail('QR identity not found', 404) }
  return { user, qr }
}

const PATCH_SCHEMA = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  publicName: z.string().trim().max(60).optional().or(z.literal('')),
  publicInstructions: z.string().trim().max(300).optional().or(z.literal('')),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  privateNotes: z.string().trim().max(1000).optional().or(z.literal('')),
  privateMeta: z.string().max(4000).optional(),
  photo: z.string().max(300_000).optional().or(z.literal('')),
  theme: z.string().max(30).optional(),
  accent: z.string().max(9).optional(),
  language: z.string().max(5).optional(),
  collectionId: z.string().optional().or(z.literal('')),
  fieldVisibility: z.string().max(4000).optional(),
  contactActions: z.string().max(1000).optional(),
  publicMeta: z.string().max(8000).optional(),
  medicalAlert: z.string().trim().max(200).optional().or(z.literal('')),
  medicalAlertOn: z.boolean().optional(),
  notifPrefs: z.string().max(1000).optional(),
  scheduledChange: z.string().max(500).optional().or(z.literal('')),
  note: z.string().max(200).optional(),
})

/** GET a single QR (owner only). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { qr, error } = await ownedQr(req, (await params).id)
  if (error) return error
  const [history, versions, scans] = await Promise.all([
    db.qrStatusHistory.findMany({ where: { qrId: qr.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
    db.qrProfileVersion.findMany({ where: { qrId: qr.id }, orderBy: { version: 'desc' }, take: 10 }),
    db.scanEvent.findMany({ where: { qrId: qr.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ])
  const item = await db.item.findUnique({ where: { qrId: qr.id } })
  const emergency = await db.emergencyProfile.findUnique({ where: { qrId: qr.id } })
  return ok({ qr, history, versions, scans, item, emergency })
}

/** PATCH - edit profile. Every change is versioned; identity stays intact. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { qr, error } = await ownedQr(req, (await params).id)
  if (error) return error

  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data
  if (d.photo === '') d.photo = undefined

  const latest = await db.qrProfileVersion.findFirst({ where: { qrId: qr.id }, orderBy: { version: 'desc' } })
  const nextVersion = (latest?.version ?? 0) + 1

  const updated = await db.qrIdentity.update({
    where: { id: qr.id },
    data: {
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.category !== undefined ? { category: d.category } : {}),
      ...(d.publicName !== undefined ? { publicName: d.publicName || null } : {}),
      ...(d.publicInstructions !== undefined ? { publicInstructions: d.publicInstructions || null } : {}),
      ...(d.description !== undefined ? { description: d.description || null } : {}),
      ...(d.privateNotes !== undefined ? { privateNotes: d.privateNotes || null } : {}),
      ...(d.privateMeta !== undefined ? { privateMeta: d.privateMeta } : {}),
      ...(d.photo !== undefined ? { photo: d.photo || null } : {}),
      ...(d.theme !== undefined ? { theme: d.theme } : {}),
      ...(d.accent !== undefined ? { accent: d.accent } : {}),
      ...(d.language !== undefined ? { language: d.language } : {}),
      ...(d.collectionId !== undefined ? { collectionId: d.collectionId || null } : {}),
      ...(d.fieldVisibility !== undefined ? { fieldVisibility: d.fieldVisibility } : {}),
      ...(d.contactActions !== undefined ? { contactActions: d.contactActions } : {}),
      ...(d.publicMeta !== undefined ? { publicMeta: d.publicMeta } : {}),
      ...(d.medicalAlert !== undefined ? { medicalAlert: d.medicalAlert || null } : {}),
      ...(d.medicalAlertOn !== undefined ? { medicalAlertOn: d.medicalAlertOn } : {}),
      ...(d.notifPrefs !== undefined ? { notifPrefs: d.notifPrefs } : {}),
      ...(d.scheduledChange !== undefined ? { scheduledChange: d.scheduledChange || null } : {}),
    },
  })

  await db.qrProfileVersion.create({
    data: {
      qrId: qr.id,
      version: nextVersion,
      snapshot: JSON.stringify({
        publicName: updated.publicName,
        publicInstructions: updated.publicInstructions,
        publicMeta: updated.publicMeta,
        fieldVisibility: updated.fieldVisibility,
        contactActions: updated.contactActions,
        theme: updated.theme,
        accent: updated.accent,
        medicalAlert: updated.medicalAlert,
        medicalAlertOn: updated.medicalAlertOn,
      }),
      note: d.note || 'Profile updated',
    },
  })

  return ok({ qr: updated })
}

/** DELETE - permanent revocation + full removal (destructive, confirmed in UI). */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { qr, error } = await ownedQr(req, (await params).id)
  if (error) return error
  await db.qrIdentity.delete({ where: { id: qr.id } })
  await db.qrStatusHistory.createMany({
    data: [{ qrId: qr.id, fromStatus: qr.status, toStatus: 'REVOKED', reason: 'Identity deleted by owner' }],
  }).catch(() => undefined)
  return ok({ deleted: true })
}
