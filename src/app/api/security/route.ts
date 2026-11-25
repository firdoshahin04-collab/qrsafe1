import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

/** Active sessions + security overview for the customer. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const sessions = await db.session.findMany({
    where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true, expiresAt: true, userAgent: true },
  })

  const authFails = await db.securityEvent.findMany({
    where: { category: 'AUTH_FAIL', actor: user.email },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { createdAt: true },
  })

  return ok({
    sessions: sessions.map((s) => ({
      ...s,
      current: s.userAgent === (req.headers.get('user-agent') || '').slice(0, 200),
      device: (s.userAgent || 'Unknown device').slice(0, 60),
    })),
    recentFailedLogins: authFails.map((a) => a.createdAt),
  })
}

/** Revoke a specific session (or all others). */
export async function DELETE(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (id === 'all') {
    await db.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } })
    return ok({ revoked: 'all' })
  }
  if (!id) return ok({ revoked: 0 })
  const res = await db.session.updateMany({ where: { id, userId: user.id }, data: { revokedAt: new Date() } })
  return ok({ revoked: res.count })
}
