import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

/** Dashboard overview - every number computed from real records. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const [qrs, active, paused, revoked, items, lostItems, foundReports, recovered, emergencyProfiles, familyMembers, unread] =
    await Promise.all([
      db.qrIdentity.count({ where: { ownerId: user.id } }),
      db.qrIdentity.count({ where: { ownerId: user.id, status: 'ACTIVE' } }),
      db.qrIdentity.count({ where: { ownerId: user.id, status: 'PAUSED' } }),
      db.qrIdentity.count({ where: { ownerId: user.id, status: 'REVOKED' } }),
      db.item.count({ where: { ownerId: user.id } }),
      db.item.count({ where: { ownerId: user.id, state: 'LOST' } }),
      db.foundReport.count({ where: { qr: { ownerId: user.id }, status: 'NEW' } }),
      db.recoveryCase.count({ where: { qr: { ownerId: user.id }, status: 'RECOVERED' } }),
      db.emergencyProfile.count({ where: { ownerId: user.id } }),
      db.familyMember.count({ where: { ownerId: user.id } }),
      db.notification.count({ where: { userId: user.id, read: false } }),
    ])

  const recentScans = await db.scanEvent.findMany({
    where: { qr: { ownerId: user.id } },
    orderBy: { createdAt: 'desc' },
    take: 6,
    include: { qr: { select: { name: true, ref: true, purpose: true } } },
  })
  const recentNotifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
  const recentCases = await db.recoveryCase.findMany({
    where: { qr: { ownerId: user.id }, status: { notIn: ['CLOSED'] } },
    orderBy: { updatedAt: 'desc' },
    take: 4,
    include: { qr: { select: { name: true, ref: true } } },
  })

  return ok({
    stats: {
      totalQrs: qrs,
      activeQrs: active,
      pausedQrs: paused,
      revokedQrs: revoked,
      items,
      lostItems,
      foundReports,
      recovered,
      emergencyProfiles,
      familyMembers,
      unreadNotifications: unread,
    },
    recentScans,
    recentNotifications,
    recentCases,
  })
}
