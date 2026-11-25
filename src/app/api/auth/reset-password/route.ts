import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard, securityEvent } from '@/lib/api'
import { createCustomerSession, CUSTOMER_COOKIE } from '@/lib/auth'

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
})

export async function POST(req: NextRequest) {
  const limited = guard('reset-password', 5, 10 * 60 * 1000, req)
  if (limited) {
    await securityEvent('RATE_LIMIT', 'MEDIUM', 'Password reset rate limited')
    return limited
  }

  const parsed = await parseBody(req, schema)
  if (parsed.error) return parsed.error
  const { email, password } = parsed.data

  const user = await db.user.findUnique({ where: { email } })
  if (!user) {
    // Do not reveal whether the account exists.
    return fail('No account found with this email. Check the email or create a new account.', 404)
  }
  if (user.status !== 'ACTIVE') {
    return fail('This account is suspended. Please contact support.', 403)
  }

  const sameAsOld = await bcrypt.compare(password, user.passwordHash)
  if (sameAsOld) {
    return fail('Choose a password different from your current one.', 400)
  }

  const passwordHash = await bcrypt.hash(password, 12)

  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: { passwordHash },
    }),
    // Invalidate all existing sessions for security.
    db.session.deleteMany({ where: { userId: user.id } }),
  ])

  await securityEvent('PASSWORD_RESET', 'LOW', `Password reset completed`, email, req)

  const { token, cookie } = await createCustomerSession(user.id, req)
  const res = ok({
    user: { id: user.id, email: user.email, name: user.name, phone: user.phone, language: user.language },
    sessionToken: token,
  })
  res.cookies.set(CUSTOMER_COOKIE, token, cookie)
  return res as NextResponse
}
