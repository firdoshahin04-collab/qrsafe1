import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'
import { notify } from '@/lib/notify'

export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const profiles = await db.emergencyProfile.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: 'asc' },
    include: { qr: { select: { id: true, ref: true, name: true, status: true, purpose: true } } },
  })
  return ok({ profiles })
}

const CREATE = z.object({
  personName: z.string().trim().min(2).max(80),
  relation: z.enum(['SELF', 'CHILD', 'ELDER', 'ADULT']),
  preferredName: z.string().trim().max(60).optional().or(z.literal('')),
  qrId: z.string().optional().or(z.literal('')),
  language: z.string().max(5).optional(),
  instructions: z.string().trim().max(300).optional().or(z.literal('')),
  medicalAlert: z.string().trim().max(200).optional().or(z.literal('')),
  medicalAlertOn: z.boolean().optional().default(false),
  contacts: z.string().max(3000).optional(), // json [{name, phone, relation}]
  guardianApproved: z.boolean().optional().default(false),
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
    const existing = await db.emergencyProfile.findUnique({ where: { qrId: d.qrId } })
    if (existing) return fail('This QR already has an emergency profile', 409)
    // sync the QR purpose so scanning routes to the emergency experience
    await db.qrIdentity.update({ where: { id: d.qrId }, data: { purpose: 'EMERGENCY' } })
  }

  // Medical alerts are never public unless explicitly approved (Section 8.8).
  let consent: Awaited<ReturnType<typeof db.consentRecord.create>> | null = null
  if (d.medicalAlertOn && d.medicalAlert) {
    consent = await db.consentRecord.create({
      data: { userId: user.id, scope: 'MEDICAL_ALERT', target: d.personName, granted: true, detail: 'Owner approved a specific medical alert for public emergency display' },
    })
  }
  if (d.relation === 'CHILD' && d.guardianApproved) {
    await db.consentRecord.create({
      data: { userId: user.id, scope: 'CHILD_PROFILE', target: d.personName, granted: true, detail: 'Guardian approved emergency profile' },
    }).catch(() => undefined)
  }

  const profile = await db.emergencyProfile.create({
    data: {
      ownerId: user.id,
      personName: d.personName,
      relation: d.relation,
      preferredName: d.preferredName || null,
      qrId: d.qrId || null,
      language: d.language || 'en',
      instructions: d.instructions || null,
      medicalAlert: d.medicalAlert || null,
      medicalAlertOn: !!d.medicalAlertOn && !!d.medicalAlert,
      contacts: d.contacts || '[]',
      guardianApproved: d.relation === 'CHILD' ? !!d.guardianApproved : true,
      approvedBy: d.relation === 'CHILD' ? user.name : null,
    },
  })
  return ok({ profile, consentRecorded: !!consent }, 201)
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  personName: z.string().trim().min(2).max(80).optional(),
  preferredName: z.string().trim().max(60).optional().or(z.literal('')),
  qrId: z.string().optional().or(z.literal('')),
  language: z.string().max(5).optional(),
  instructions: z.string().trim().max(300).optional().or(z.literal('')),
  medicalAlert: z.string().trim().max(200).optional().or(z.literal('')),
  medicalAlertOn: z.boolean().optional(),
  contacts: z.string().max(3000).optional(),
  guardianApproved: z.boolean().optional(),
})

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data
  const profile = await db.emergencyProfile.findUnique({ where: { id: d.id } })
  if (!profile || profile.ownerId !== user.id) return fail('Emergency profile not found', 404)

  const data: Record<string, unknown> = {}
  if (d.personName) data.personName = d.personName
  if (d.preferredName !== undefined) data.preferredName = d.preferredName || null
  if (d.language) data.language = d.language
  if (d.instructions !== undefined) data.instructions = d.instructions || null
  if (d.medicalAlert !== undefined) data.medicalAlert = d.medicalAlert || null
  if (d.medicalAlertOn !== undefined) data.medicalAlertOn = d.medicalAlertOn
  if (d.contacts) data.contacts = d.contacts
  if (d.guardianApproved !== undefined) data.guardianApproved = d.guardianApproved
  if (d.qrId !== undefined && d.qrId !== profile.qrId) {
    if (d.qrId) {
      const qr = await db.qrIdentity.findUnique({ where: { id: d.qrId } })
      if (!qr || qr.ownerId !== user.id) return fail('QR identity not found', 404)
      await db.emergencyProfile.updateMany({ where: { qrId: d.qrId }, data: { qrId: null } })
      await db.qrIdentity.update({ where: { id: d.qrId }, data: { purpose: 'EMERGENCY' } })
    }
    data.qrId = d.qrId || null
  }

  const updated = await db.emergencyProfile.update({ where: { id: profile.id }, data })
  await notify({
    userId: user.id,
    type: 'SYSTEM',
    title: 'Emergency profile updated',
    body: `The emergency profile for ${updated.personName} was updated. Changes apply to future scans immediately.`,
    link: 'emergency',
  })
  return ok({ profile: updated })
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing profile id', 400)
  const profile = await db.emergencyProfile.findUnique({ where: { id } })
  if (!profile || profile.ownerId !== user.id) return fail('Emergency profile not found', 404)
  await db.emergencyProfile.delete({ where: { id } })
  return ok({ deleted: true })
}
