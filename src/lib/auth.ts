import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { sha256, generateToken } from '@/lib/crypto'

export const CUSTOMER_COOKIE = 'qrsafe_session'
export const ADMIN_COOKIE = 'qrsafe_admin_session'
const CUSTOMER_TTL_MS = 1000 * 60 * 60 * 24 * 14 // 14 days
const ADMIN_TTL_MS = 1000 * 60 * 60 * 8 // 8 hours - privileged, shorter

function cookieOpts(maxAgeSeconds: number) {
  return {
    httpOnly: true as const,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  }
}

/**
 * Resolve the raw session token for a request.
 *
 * Primary source: the HttpOnly cookie (normal browsers).
 * Fallback source: `Authorization: Bearer <token>` header - this keeps the
 * app fully functional inside embedded/iframe previews where third-party
 * cookie policies strip SameSite cookies on every request.
 */
function rawSessionToken(req: NextRequest): string | null {
  const fromCookie = req.cookies.get(CUSTOMER_COOKIE)?.value
  if (fromCookie) return fromCookie
  const header = req.headers.get('authorization')
  if (header?.startsWith('Bearer ') && header.length > 10) return header.slice(7).trim()
  return null
}

function rawAdminToken(req: NextRequest): string | null {
  const fromCookie = req.cookies.get(ADMIN_COOKIE)?.value
  if (fromCookie) return fromCookie
  const header = req.headers.get('authorization')
  if (header?.startsWith('Bearer ') && header.length > 10) return header.slice(7).trim()
  return null
}

// ---------------------------------------------------------------------------
// CUSTOMER SESSIONS
// ---------------------------------------------------------------------------

export async function createCustomerSession(userId: string, req: NextRequest) {
  const token = generateToken(32)
  await db.session.create({
    data: {
      token: sha256(token),
      userId,
      ipHash: null,
      userAgent: req.headers.get('user-agent')?.slice(0, 200) ?? null,
      expiresAt: new Date(Date.now() + CUSTOMER_TTL_MS),
    },
  })
  const res = { token }
  return { token, cookie: cookieOpts(CUSTOMER_TTL_MS / 1000) }
}

export async function getCustomerFromReq(req: NextRequest) {
  const raw = rawSessionToken(req)
  if (!raw) return null
  const session = await db.session.findUnique({
    where: { token: sha256(raw) },
    include: { user: true },
  })
  if (!session) return null
  if (session.expiresAt < new Date() || session.revokedAt) return null
  if (session.user.status !== 'ACTIVE') return null
  return session.user
}

export async function revokeCustomerSession(rawToken: string) {
  await db.session.updateMany({
    where: { token: sha256(rawToken) },
    data: { revokedAt: new Date() },
  })
}

export async function revokeAllCustomerSessions(userId: string) {
  await db.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

// ---------------------------------------------------------------------------
// ADMIN SESSIONS
// ---------------------------------------------------------------------------

export async function createAdminSession(adminId: string, req: NextRequest) {
  const token = generateToken(32)
  await db.adminSession.create({
    data: {
      token: sha256(token),
      adminId,
      userAgent: req.headers.get('user-agent')?.slice(0, 200) ?? null,
      expiresAt: new Date(Date.now() + ADMIN_TTL_MS),
    },
  })
  return { token, cookie: cookieOpts(ADMIN_TTL_MS / 1000) }
}

export async function getAdminFromReq(req: NextRequest) {
  const raw = rawAdminToken(req)
  if (!raw) return null
  const session = await db.adminSession.findUnique({
    where: { token: sha256(raw) },
    include: { admin: true },
  })
  if (!session) return null
  if (session.expiresAt < new Date() || session.revokedAt) return null
  if (session.admin.status !== 'ACTIVE') return null
  return session.admin
}

export async function revokeAdminSession(rawToken: string) {
  await db.adminSession.updateMany({
    where: { token: sha256(rawToken) },
    data: { revokedAt: new Date() },
  })
}

export async function revokeAllAdminSessions(adminId: string) {
  await db.adminSession.updateMany({
    where: { adminId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

// ---------------------------------------------------------------------------
// API KEY AUTH (scoped, for developer feature)
// ---------------------------------------------------------------------------

export async function getApiKeyOwner(req: NextRequest) {
  const header = req.headers.get('authorization')
  if (!header?.startsWith('Bearer sk_')) return null
  const raw = header.slice(7)
  const key = await db.apiKey.findUnique({ where: { keyHash: sha256(raw) } })
  if (!key || key.revokedAt) return null
  if (key.expiresAt && key.expiresAt < new Date()) return null
  await db.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } })
  return { user: await db.user.findUnique({ where: { id: key.ownerId } }), key }
}
