/**
 * Sets the platform owner's admin credentials (owner request):
 *   email:    mdkamrealam858788@gmail.com
 *   password: Danish@8587
 *
 * The DB already contains a staff account with that email (PRODUCT_MANAGER).
 * It is PROMOTED to SUPER_ADMIN "Platform Owner" and given the requested
 * password. The legacy admin@qrsafe.in SUPER_ADMIN is suspended (login
 * disabled) so the owner credentials are the single admin login path.
 * All existing admin sessions are revoked so the change applies immediately.
 *
 * Run: bun scripts/set-admin-credentials.ts
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { applyNormalizedDatabaseUrl } from '../src/lib/prisma-url'

const NEW_EMAIL = 'mdkamrealam858788@gmail.com'
const NEW_PASSWORD = 'Danish@8587'
const LEGACY_EMAIL = 'admin@qrsafe.in'

// Portable SQLite path (works on any machine, any package manager).
applyNormalizedDatabaseUrl()

const db = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash(NEW_PASSWORD, 12)

  const existing = await db.adminUser.findUnique({ where: { email: NEW_EMAIL } })
  if (!existing) {
    console.error(`Expected account ${NEW_EMAIL} not found - nothing to update.`)
    process.exit(1)
  }

  // 1. Promote the owner account and set the requested password.
  await db.adminUser.update({
    where: { id: existing.id },
    data: {
      role: 'SUPER_ADMIN',
      name: 'Platform Owner',
      passwordHash,
      mustChangePw: false,
      status: 'ACTIVE',
      failedAttempts: 0,
      lockedUntil: null,
      mfaEnabled: false,
      mfaSecret: null,
    },
  })

  // 2. Suspend the legacy admin login (single owner path).
  const legacy = await db.adminUser.findUnique({ where: { email: LEGACY_EMAIL } })
  if (legacy && legacy.id !== existing.id) {
    await db.adminUser.update({
      where: { id: legacy.id },
      data: { status: 'SUSPENDED', failedAttempts: 0, lockedUntil: null },
    })
    await db.adminSession.updateMany({
      where: { adminId: legacy.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  // 3. Revoke every existing session of the owner account as well.
  await db.adminSession.updateMany({
    where: { adminId: existing.id, revokedAt: null },
    data: { revokedAt: new Date() },
  })

  // 4. Invalidate outstanding password-reset tokens for both accounts.
  await db.adminResetToken.updateMany({
    where: { adminId: { in: [existing.id, ...(legacy ? [legacy.id] : [])] }, usedAt: null },
    data: { usedAt: new Date() },
  })

  console.log(`Owner account promoted: ${NEW_EMAIL} -> SUPER_ADMIN (password updated)`)
  console.log(`Legacy admin ${LEGACY_EMAIL} suspended; all admin sessions revoked.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
