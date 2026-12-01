import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const members = await db.familyMember.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: 'asc' } })
  const qrCounts = await db.qrIdentity.groupBy({ by: ['id'], where: { ownerId: user.id }, _count: { id: true } })
  return ok({ members })
}

const CREATE = z.object({
  name: z.string().trim().min(2).max(80),
  relation: z.string().trim().min(2).max(30),
  ageGroup: z.enum(['ADULT', 'CHILD', 'ELDER']),
  age: z.number().int().min(0).max(120).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  photo: z.string().max(300_000).optional().or(z.literal('')),
  permissions: z.string().max(500).optional(),
})

export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const d = parsed.data

  // Children's privacy: guardian consent is recorded explicitly (Section 8.7).
  let consent: Awaited<ReturnType<typeof db.consentRecord.create>> | null = null
  if (d.ageGroup === 'CHILD') {
    consent = await db.consentRecord.create({
      data: { userId: user.id, scope: 'CHILD_PROFILE', target: d.name, granted: true, detail: 'Guardian authorises child profile with restricted publication' },
    })
  }

  const member = await db.familyMember.create({
    data: {
      ownerId: user.id,
      name: d.name,
      relation: d.relation,
      ageGroup: d.ageGroup,
      age: d.age ?? null,
      phone: d.phone || null,
      photo: d.photo || null,
      permissions: d.permissions || JSON.stringify({ receiveNotifications: d.ageGroup !== 'CHILD' }),
    },
  })
  return ok({ member, consentRecorded: !!consent }, 201)
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(80).optional(),
  relation: z.string().trim().max(30).optional(),
  ageGroup: z.enum(['ADULT', 'CHILD', 'ELDER']).optional(),
  age: z.number().int().min(0).max(120).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  photo: z.string().max(300_000).optional().or(z.literal('')),
  contactVerified: z.boolean().optional(),
  availability: z.enum(['AVAILABLE', 'TEMP_UNAVAILABLE', 'ALT_CONTACT']).optional(),
  altContact: z.string().trim().max(120).optional().or(z.literal('')),
  permissions: z.string().max(500).optional(),
})

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const d = parsed.data
  const member = await db.familyMember.findUnique({ where: { id: d.id } })
  if (!member || member.ownerId !== user.id) return fail('Family member not found', 404)

  const data: Record<string, unknown> = {}
  if (d.name) data.name = d.name
  if (d.relation) data.relation = d.relation
  if (d.ageGroup) data.ageGroup = d.ageGroup
  if (d.age !== undefined) data.age = d.age
  if (d.phone !== undefined) {
    data.phone = d.phone || null
    if (d.phone !== member.phone) data.contactVerified = false // re-verification required on change
  }
  if (d.photo) data.photo = d.photo
  if (d.contactVerified !== undefined) data.contactVerified = d.contactVerified
  if (d.availability) data.availability = d.availability
  if (d.altContact !== undefined) data.altContact = d.altContact || null
  if (d.permissions) data.permissions = d.permissions

  const updated = await db.familyMember.update({ where: { id: member.id }, data })
  return ok({ member: updated })
}

export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing member id', 400)
  const member = await db.familyMember.findUnique({ where: { id } })
  if (!member || member.ownerId !== user.id) return fail('Family member not found', 404)
  await db.familyMember.delete({ where: { id } })
  return ok({ deleted: true })
}
