import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard, securityEvent } from '@/lib/api'
import { createAdminSession, ADMIN_COOKIE, revokeAdminSession } from '@/lib/auth'
import { audit } from '@/lib/audit'
import { verifyTotp } from '@/lib/crypto'

const STEP1 = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

const LOCKOUT_THRESHOLD = 5
const LOCKOUT_MINUTES = 15

/**
 * Step 1 of admin auth: credentials.
 * If the account has MFA enabled, responds with {mfaRequired:true} and an
 * opaque challenge token (not a session). Step 2 verifies TOTP to mint the
 * real session cookie. Brute force protection via lockout + rate limit.
 */
export async function POST(req: NextRequest) {
  const limited = guard('admin-login', 8, 10 * 60 * 1000, req)
  if (limited) {
    await securityEvent('RATE_LIMIT', 'MEDIUM', 'Admin login rate limited')
    return limited
  }

  const parsed = await parseBody(req, STEP1)
  if (parsed.error) return parsed.error
  const { email, password } = parsed.data

  const admin = await db.adminUser.findUnique({ where: { email } })
  const invalid = fail('Invalid credentials', 401)

  if (!admin) {
    await securityEvent('ADMIN_FAIL', 'MEDIUM', `Admin login failed for ${email.slice(0, 3)}***`, email, req)
    return invalid
  }
  if (admin.status !== 'ACTIVE') {
    return fail('This administrator account is suspended.', 403)
  }
  if (admin.lockedUntil && admin.lockedUntil > new Date()) {
    const mins = Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 60000)
    return fail(`Account temporarily locked. Try again in ${mins} minute${mins > 1 ? 's' : ''}.`, 423)
  }

  const match = await bcrypt.compare(password, admin.passwordHash)
  if (!match) {
    const attempts = admin.failedAttempts + 1
    await db.adminUser.update({
      where: { id: admin.id },
      data: {
        failedAttempts: attempts,
        lockedUntil: attempts >= LOCKOUT_THRESHOLD ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000) : null,
      },
    })
    await securityEvent('ADMIN_FAIL', attempts >= LOCKOUT_THRESHOLD ? 'HIGH' : 'MEDIUM', `Admin login failed (${attempts} attempts) for ${email.slice(0, 3)}***`, email, req)
    if (attempts >= LOCKOUT_THRESHOLD) {
      return fail('Too many failed attempts. Account locked for 15 minutes.', 423)
    }
    return invalid
  }

  await db.adminUser.update({ where: { id: admin.id }, data: { failedAttempts: 0, lockedUntil: null } })

  if (admin.mfaEnabled && admin.mfaSecret) {
    // Mint a short-lived challenge instead of a session.
    const challenge = (await import('@/lib/crypto')).generateToken(16)
    await db.systemSetting.upsert({
      where: { key: `mfa_challenge:${challenge}` },
      update: { value: admin.id, updatedAt: new Date() },
      create: { key: `mfa_challenge:${challenge}`, value: admin.id },
    })
    return ok({ mfaRequired: true, challenge })
  }

  return finalizeLogin(admin, req)
}

const STEP2 = z.object({
  challenge: z.string().min(10),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
})

/** Step 2: TOTP verification -> real admin session. */
export async function PUT(req: NextRequest) {
  const limited = guard('admin-mfa', 10, 10 * 60 * 1000, req)
  if (limited) return limited

  const parsed = await parseBody(req, STEP2)
  if (parsed.error) return parsed.error
  const { challenge, code } = parsed.data

  const record = await db.systemSetting.findUnique({ where: { key: `mfa_challenge:${challenge}` } })
  if (!record || Date.now() - record.updatedAt.getTime() > 5 * 60 * 1000) {
    return fail('Verification session expired. Please sign in again.', 440)
  }
  const admin = await db.adminUser.findUnique({ where: { id: record.value } })
  if (!admin || !admin.mfaSecret) return fail('Invalid verification session', 400)

  if (!verifyTotp(admin.mfaSecret, code)) {
    await securityEvent('ADMIN_FAIL', 'MEDIUM', 'Admin MFA verification failed', admin.email, req)
    return fail('Invalid verification code', 401)
  }

  await db.systemSetting.delete({ where: { key: `mfa_challenge:${challenge}` } }).catch(() => undefined)
  return finalizeLogin(admin, req)
}

async function finalizeLogin(admin: { id: string; email: string; name: string; role: string; mustChangePw: boolean }, req: NextRequest) {
  const { token, cookie } = await createAdminSession(admin.id, req)
  await audit({ actor: null as never, action: 'ADMIN_LOGIN_SUCCESS', target: admin.email, detail: { role: admin.role } }).catch(() => undefined)
  const res = ok({
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role, mustChangePw: admin.mustChangePw },
    sessionToken: token,
  })
  res.cookies.set(ADMIN_COOKIE, token, cookie)
  return res as NextResponse
}

export async function DELETE(req: NextRequest) {
  const raw = req.cookies.get(ADMIN_COOKIE)?.value
  if (raw) await revokeAdminSession(raw)
  const res = ok({ loggedOut: true })
  res.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
  return res as NextResponse
}
