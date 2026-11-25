import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard } from '@/lib/api'
import { createCustomerSession, CUSTOMER_COOKIE } from '@/lib/auth'

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  marketingConsent: z.boolean().optional().default(false),
})

export async function POST(req: NextRequest) {
  const limited = guard('register', 6, 10 * 60 * 1000, req)
  if (limited) return limited

  const regEnabled = await db.systemSetting.findUnique({ where: { key: 'registration.enabled' } })
  if (regEnabled && regEnabled.value === 'false') {
    return fail('New registrations are temporarily disabled. Please contact support.', 403)
  }

  const parsed = await parseBody(req, schema)
  if (parsed.error) return parsed.error
  const { name, email, password, phone, marketingConsent } = parsed.data

  const existing = await db.user.findUnique({ where: { email } })
  if (existing) {
    return fail('An account with this email already exists. Try signing in instead.', 409)
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await db.user.create({
    data: {
      email,
      passwordHash,
      name,
      phone: phone || null,
      marketingConsent,
      preferences: JSON.stringify({ channel_EMAIL: true }),
    },
    select: { id: true, email: true, name: true, phone: true, language: true },
  })

  await db.consentRecord.create({
    data: { userId: user.id, scope: 'TERMS', granted: true, detail: 'Account registration' },
  })
  if (marketingConsent) {
    await db.consentRecord.create({
      data: { userId: user.id, scope: 'MARKETING', granted: true, detail: 'Opted in during registration' },
    })
  }

  const { token, cookie } = await createCustomerSession(user.id, req)
  const res = ok({ user, sessionToken: token }, 201)
  res.cookies.set(CUSTOMER_COOKIE, token, cookie)
  return res as NextResponse
}

export async function GET() {
  return fail('Use POST to register', 405)
}
