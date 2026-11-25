import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

const SCHEMA = z.object({
  ids: z.array(z.string()).min(1).max(100),
  action: z.enum(['pause', 'activate', 'move_collection', 'set_notifs']),
  collectionId: z.string().optional(),
  notifPrefs: z.string().max(1000).optional(),
})

/** Feature 04: bulk QR actions - permissions validated per QR individually. */
export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, SCHEMA)
  if (parsed.error) return parsed.error
  const { ids, action, collectionId, notifPrefs } = parsed.data

  // Only operate on QRs the user actually owns.
  const owned = await db.qrIdentity.findMany({ where: { id: { in: ids }, ownerId: user.id } })
  const results = { processed: 0, skipped: 0 }

  if (action === 'move_collection' && collectionId) {
    const col = await db.collection.findFirst({ where: { id: collectionId, ownerId: user.id } })
    if (!col) return fail('Collection not found', 404)
  }

  for (const qr of owned) {
    if (action === 'pause' && qr.status !== 'ACTIVE') {
      results.skipped++
      continue
    }
    if (action === 'activate' && (qr.status === 'REVOKED' || qr.status === 'ACTIVE')) {
      results.skipped++
      continue
    }
    if (action === 'pause') {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'PAUSED' } })
      await db.qrStatusHistory.create({ data: { qrId: qr.id, fromStatus: qr.status, toStatus: 'PAUSED', actor: 'owner', reason: 'Bulk pause' } })
    } else if (action === 'activate') {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { status: 'ACTIVE' } })
      await db.qrStatusHistory.create({ data: { qrId: qr.id, fromStatus: qr.status, toStatus: 'ACTIVE', actor: 'owner', reason: 'Bulk activation' } })
    } else if (action === 'move_collection') {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { collectionId: collectionId || null } })
    } else if (action === 'set_notifs' && notifPrefs) {
      await db.qrIdentity.update({ where: { id: qr.id }, data: { notifPrefs } })
    }
    results.processed++
  }

  return ok({ results, requested: ids.length, owned: owned.length })
}
