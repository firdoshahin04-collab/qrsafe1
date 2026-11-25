import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard, securityEvent } from '@/lib/api'
import { createCustomerSession, CUSTOMER_COOKIE } from '@/lib/auth'

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required').max(72),
})

export async function POST(req: NextRequest) {
  const limited = guard('login', 10, 5 * 60 * 1000, req)
  if (limited) {
    await securityEvent('RATE_LIMIT', 'MEDIUM', 'Customer login rate limited')
    return limited
  }

  const parsed = await parseBody(req, schema)
  if (parsed.error) return parsed.error
  const { email, password } = parsed.data

  const user = await db.user.findUnique({ where: { email } })
  // Uniform error - do not reveal whether the account exists.
  const invalid = fail('Invalid email or password', 401)
  if (!user) {
    await securityEvent('AUTH_FAIL', 'LOW', `Customer login failed for ${email.slice(0, 3)}***`, email, req)
    return invalid
  }
  if (user.status !== 'ACTIVE') {
    return fail('This account is suspended. Please contact support.', 403)
  }
  const match = await bcrypt.compare(password, user.passwordHash)
  if (!match) {
    await securityEvent('AUTH_FAIL', 'LOW', `Customer login failed for ${email.slice(0, 3)}***`, email, req)
    return invalid
  }

  const { token, cookie } = await createCustomerSession(user.id, req)
  const res = ok({
    user: { id: user.id, email: user.email, name: user.name, phone: user.phone, language: user.language },
    sessionToken: token,
  })
  res.cookies.set(CUSTOMER_COOKIE, token, cookie)
  return res as NextResponse
}
