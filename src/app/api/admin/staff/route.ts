import { NextRequest } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS, ROLE_PERMISSIONS, ROLE_LABELS } from '@/lib/permissions'
import { audit } from '@/lib/audit'
import { revokeAllAdminSessions } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.STAFF_VIEW)
  if (error) return error
  const staff = await db.adminUser.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, name: true, role: true, status: true, mfaEnabled: true, createdAt: true },
  })
  const sessions = await db.adminSession.findMany({ where: { revokedAt: null, expiresAt: { gt: new Date() } }, select: { adminId: true } })
  const activeByAdmin = new Map<string, number>()
  for (const s of sessions) activeByAdmin.set(s.adminId, (activeByAdmin.get(s.adminId) || 0) + 1)

  return ok({
    staff: staff.map((s) => ({ ...s, roleLabel: ROLE_LABELS[s.role] ?? s.role, activeSessions: activeByAdmin.get(s.id) || 0 })),
    availableRoles: Object.keys(ROLE_PERMISSIONS),
    rolePermissions: ROLE_PERMISSIONS,
  })
}

const CREATE = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(2).max(80),
  role: z.enum(['SUPER_ADMIN', 'ORDER_MANAGER', 'CUSTOMER_SUPPORT', 'PRODUCT_MANAGER', 'FINANCE_MANAGER', 'OPERATIONS_MANAGER', 'SECURITY_REVIEWER']),
  password: z.string().min(12, 'Staff passwords need at least 12 characters').max(72),
})

/** Only Super Admin can provision staff. No self-promotion possible. */
export async function POST(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.STAFF_MANAGE)
  if (error) return error
  if (admin.role !== 'SUPER_ADMIN') return fail('Only the Super Admin can create staff accounts.', 403)

  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const d = parsed.data

  if (await db.adminUser.findUnique({ where: { email: d.email } })) {
    return fail('A staff account with this email already exists', 409)
  }

  const staff = await db.adminUser.create({
    data: {
      email: d.email,
      name: d.name,
      role: d.role,
      passwordHash: await bcrypt.hash(d.password, 12),
      mustChangePw: true,
    },
    select: { id: true, email: true, name: true, role: true },
  })
  await audit({ actor: admin, action: 'STAFF_CREATED', target: d.email, detail: { role: d.role } })
  return ok({ staff }, 201)
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  action: z.enum(['suspend', 'unsuspend', 'set_role', 'revoke_sessions', 'reset_password', 'set_email']),
  role: z.enum(['SUPER_ADMIN', 'ORDER_MANAGER', 'CUSTOMER_SUPPORT', 'PRODUCT_MANAGER', 'FINANCE_MANAGER', 'OPERATIONS_MANAGER', 'SECURITY_REVIEWER']).optional(),
  password: z.string().min(12).max(72).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.STAFF_MANAGE)
  if (error) return error
  if (admin.role !== 'SUPER_ADMIN') return fail('Only the Super Admin can manage staff.', 403)

  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const { id, action, role, password, email } = parsed.data

  const staff = await db.adminUser.findUnique({ where: { id } })
  if (!staff) return fail('Staff member not found', 404)
  if (staff.id === admin.id && (action === 'suspend')) return fail('You cannot suspend your own account', 400)
  if (staff.role === 'SUPER_ADMIN' && action === 'suspend') {
    const activeSupers = await db.adminUser.count({ where: { role: 'SUPER_ADMIN', status: 'ACTIVE' } })
    if (activeSupers <= 1) return fail('Cannot suspend the only active Super Admin', 400)
  }

  switch (action) {
    case 'suspend':
    case 'unsuspend': {
      await db.adminUser.update({ where: { id }, data: { status: action === 'suspend' ? 'SUSPENDED' : 'ACTIVE' } })
      if (action === 'suspend') await revokeAllAdminSessions(id)
      await audit({ actor: admin, action: action === 'suspend' ? 'STAFF_SUSPENDED' : 'STAFF_UNSUSPENDED', target: staff.email })
      break
    }
    case 'set_role': {
      if (!role) return fail('Role required', 400)
      await db.adminUser.update({ where: { id }, data: { role, customPerms: null } })
      await audit({ actor: admin, action: 'STAFF_ROLE_CHANGED', target: staff.email, detail: { newRole: role } })
      break
    }
    case 'revoke_sessions': {
      await revokeAllAdminSessions(id)
      await audit({ actor: admin, action: 'STAFF_SESSIONS_REVOKED', target: staff.email })
      break
    }
    case 'set_email': {
      if (!email) return fail('New email required', 400)
      if (await db.adminUser.findUnique({ where: { email } })) return fail('A staff account with this email already exists', 409)
      await db.adminUser.update({ where: { id }, data: { email } })
      await revokeAllAdminSessions(id)
      await audit({ actor: admin, action: 'STAFF_EMAIL_CHANGED', target: staff.email, detail: { newEmail: email } })
      break
    }
    case 'reset_password': {
      if (!password) return fail('New password required', 400)
      await db.adminUser.update({ where: { id }, data: { passwordHash: await bcrypt.hash(password, 12), mustChangePw: true, failedAttempts: 0, lockedUntil: null } })
      await revokeAllAdminSessions(id)
      await audit({ actor: admin, action: 'STAFF_PASSWORD_RESET', target: staff.email })
      break
    }
  }
  return ok({ success: true })
}
