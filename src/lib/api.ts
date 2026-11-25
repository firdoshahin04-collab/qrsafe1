import { NextRequest, NextResponse } from 'next/server'
import { ZodSchema } from 'zod'
import { db } from '@/lib/db'
import { getCustomerFromReq, getAdminFromReq } from '@/lib/auth'
import { hasPermission, Permission } from '@/lib/permissions'
import { rateLimit, clientKey } from '@/lib/rate-limit'
import { hashIp } from '@/lib/crypto'

export function ok<T>(data: T, statusOrInit?: number | ResponseInit) {
  if (typeof statusOrInit === 'number') {
    return NextResponse.json({ ok: true, data }, { status: statusOrInit })
  }
  return NextResponse.json({ ok: true, data }, statusOrInit)
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status })
}

export async function parseBody<T>(req: NextRequest, schema: ZodSchema<T>): Promise<{ data: T; error?: never } | { data?: never; error: NextResponse }> {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return { error: fail('Invalid JSON body', 400) }
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return { error: fail(first ? `${first.path.join('.') || 'body'}: ${first.message}` : 'Invalid input', 422) }
  }
  return { data: parsed.data }
}

/** Require an authenticated, active customer. */
export async function requireUser(req: NextRequest) {
  const user = await getCustomerFromReq(req)
  if (!user) return { error: fail('Authentication required', 401) }
  return { user }
}

/** Require an authenticated admin with the given permission(s). */
export async function requireAdmin(req: NextRequest, perms?: Permission | Permission[]) {
  const admin = await getAdminFromReq(req)
  if (!admin) return { error: fail('Administrator authentication required', 401) }
  if (perms && !hasPermission(admin, perms)) {
    return { error: fail('You do not have permission to perform this action', 403) }
  }
  return { admin }
}

/** Rate limit guard for a request scope. */
export function guard(scope: string, limit: number, windowMs: number, req: NextRequest) {
  const r = rateLimit(clientKey(req, scope), limit, windowMs)
  if (!r.ok) return fail(`Too many requests. Try again in ${r.retryAfterSec}s`, 429, { retryAfter: r.retryAfterSec })
  return null
}

export function getIpHash(req: NextRequest): string | null {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    null
  return hashIp(ip)
}

/** Log a security event (never store tokens/PII). */
export async function securityEvent(category: string, severity: 'LOW' | 'MEDIUM' | 'HIGH', detail: string, actor?: string | null, req?: NextRequest) {
  await db.securityEvent.create({
    data: {
      category,
      severity,
      detail,
      actor: actor ?? null,
      ipHash: req ? getIpHash(req) : null,
    },
  })
}
