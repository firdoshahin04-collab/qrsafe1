import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { ok, fail, requireUser } from '@/lib/api'
import bcrypt from 'bcryptjs'

/** GDPR/DPDP-style data export: everything the account holds, machine-readable. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const [profile, qrs, items, family, emergency, notifications, orders, tickets, consents, collections] = await Promise.all([
    db.user.findUnique({ where: { id: user.id }, select: { email: true, name: true, phone: true, language: true, createdAt: true, accessibility: true, preferences: true, marketingConsent: true } }),
    db.qrIdentity.findMany({ where: { ownerId: user.id }, select: { ref: true, purpose: true, name: true, category: true, status: true, publicName: true, publicInstructions: true, fieldVisibility: true, contactActions: true, createdAt: true } }),
    db.item.findMany({ where: { ownerId: user.id }, select: { name: true, category: true, state: true, serialNumber: true, purchaseDate: true, warrantyExpiry: true, createdAt: true } }),
    db.familyMember.findMany({ where: { ownerId: user.id } }),
    db.emergencyProfile.findMany({ where: { ownerId: user.id } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 200 }),
    db.order.findMany({ where: { userId: user.id }, include: { items: true } }),
    db.supportTicket.findMany({ where: { userId: user.id } }),
    db.consentRecord.findMany({ where: { userId: user.id } }),
    db.collection.findMany({ where: { ownerId: user.id } }),
  ])

  const payload = {
    exportedAt: new Date().toISOString(),
    platform: 'QRSafe',
    notice: 'This export contains your account data. Private QR profile fields are included only where you own them.',
    profile,
    qrIdentities: qrs,
    items,
    collections,
    familyMembers: family,
    emergencyProfiles: emergency,
    notifications,
    orders,
    supportTickets: tickets,
    consents,
  }

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="qrsafe-export-${user.id.slice(0, 8)}.json"`,
    },
  })
}

/** Account deletion requires password confirmation. Cascades all owned data. */
export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  let body: { password?: string } = {}
  try {
    body = await req.json()
  } catch {
    return fail('Password confirmation required', 400)
  }
  const full = await db.user.findUnique({ where: { id: user.id } })
  if (!full) return fail('Account not found', 404)
  const match = await bcrypt.compare(body.password || '', full.passwordHash)
  if (!match) return fail('Password is incorrect. Account was not deleted.', 401)

  await db.user.delete({ where: { id: user.id } })
  const res = ok({ deleted: true })
  res.cookies.set('qrsafe_session', '', { httpOnly: true, path: '/', maxAge: 0 })
  return res as NextResponse
}
