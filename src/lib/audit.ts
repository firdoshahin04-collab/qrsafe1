import { db } from '@/lib/db'
import { AdminUser } from '@prisma/client'
import { sha256 } from '@/lib/crypto'

/**
 * Tamper-evident audit chain: each record's hash covers the payload + previous hash.
 * Verification can detect deletion or modification of past records.
 */
export async function audit(entry: {
  actor: AdminUser | null
  action: string
  target?: string | null
  detail?: Record<string, unknown> | null
  result?: 'SUCCESS' | 'FAILURE'
}) {
  const prev = await db.adminAuditLog.findFirst({ orderBy: { createdAt: 'desc' }, select: { hash: true } })
  const prevHash = prev?.hash ?? null
  const payload = JSON.stringify({
    actorId: entry.actor?.id ?? null,
    actorName: entry.actor?.name ?? 'system',
    action: entry.action,
    target: entry.target ?? null,
    detail: entry.detail ?? null,
    result: entry.result ?? 'SUCCESS',
    prevHash,
  })
  const hash = sha256(payload)
  await db.adminAuditLog.create({
    data: {
      actorId: entry.actor?.id ?? null,
      actorName: entry.actor?.name ?? 'system',
      actorRole: entry.actor?.role ?? 'SYSTEM',
      action: entry.action,
      target: entry.target ?? null,
      detail: entry.detail ? JSON.stringify(entry.detail) : null,
      result: entry.result ?? 'SUCCESS',
      prevHash,
      hash,
    },
  })
}

/** Verify chain integrity of the audit log (used by security reviewer). */
export async function verifyAuditChain(): Promise<{ ok: boolean; brokenAt: string | null; checked: number }> {
  const rows = await db.adminAuditLog.findMany({ orderBy: { createdAt: 'asc' } })
  let prevHash: string | null = null
  for (const row of rows) {
    const payload = JSON.stringify({
      actorId: row.actorId,
      actorName: row.actorName,
      action: row.action,
      target: row.target,
      detail: row.detail ? JSON.parse(row.detail) : null,
      result: row.result,
      prevHash,
    })
    if (sha256(payload) !== row.hash) {
      return { ok: false, brokenAt: row.id, checked: rows.length }
    }
    prevHash = row.hash
  }
  return { ok: true, brokenAt: null, checked: rows.length }
}
