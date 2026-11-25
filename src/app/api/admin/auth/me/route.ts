import { NextRequest } from 'next/server'
import { ok } from '@/lib/api'
import { getAdminFromReq } from '@/lib/auth'
import { permissionsForRole, ROLE_LABELS } from '@/lib/permissions'

export async function GET(req: NextRequest) {
  const admin = await getAdminFromReq(req)
  if (!admin) return ok({ admin: null })
  return ok({
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      roleLabel: ROLE_LABELS[admin.role] ?? admin.role,
      permissions: permissionsForRole(admin.role, admin.customPerms),
      mfaEnabled: admin.mfaEnabled,
      mustChangePw: admin.mustChangePw,
    },
  })
}
