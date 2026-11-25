import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

/**
 * Customer management - least privilege.
 * Admins see account/operational data ONLY: never private emergency profiles,
 * medical data, or family documents (Section 13.8).
 */
export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.CUSTOMERS_VIEW)
  if (error) return error

  const url = new URL(req.url)
  const q = url.searchParams.get('q')?.trim() || ''
  const status = url.searchParams.get('status') || ''
  const page = Math.max(parseInt(url.searchParams.get('page') || '1'), 1)
  const per = Math.min(parseInt(url.searchParams.get('per') || '20'), 50)

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (q) where.OR = [{ email: { contains: q } }, { name: { contains: q } }]

  const [total, customers] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * per,
      take: per,
      select: {
        id: true, email: true, name: true, phone: true, status: true, emailVerified: true, createdAt: true,
        _count: { select: { qrs: true, orders: true, tickets: true } },
      },
    }),
  ])

  return ok({ customers, total, page, pages: Math.ceil(total / per) })
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  action: z.enum(['suspend', 'unsuspend']),
  reason: z.string().trim().min(3, 'A reason is required for account actions').max(300),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.CUSTOMERS_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const { id, action, reason } = parsed.data

  const customer = await db.user.findUnique({ where: { id } })
  if (!customer) return fail('Customer not found', 404)

  const updated = await db.user.update({
    where: { id },
    data: { status: action === 'suspend' ? 'SUSPENDED' : 'ACTIVE' },
    select: { id: true, email: true, status: true },
  })

  // Suspension revokes sessions immediately (defense in depth).
  if (action === 'suspend') {
    await db.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
  }

  await audit({
    actor: admin,
    action: action === 'suspend' ? 'CUSTOMER_SUSPENDED' : 'CUSTOMER_UNSUSPENDED',
    target: customer.email,
    detail: { reason, customerId: id },
  })

  return ok({ customer: updated })
}
