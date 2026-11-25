import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok } from '@/lib/api'

/** Public platform status page (Feature 38). No customer data, no internals. */
export async function GET() {
  const settings = await db.systemSetting.findMany({
    where: { key: { in: ['status.message', 'maintenance.mode'] } },
  })
  const map = new Map(settings.map((s) => [s.key, s.value]))
  const recentIncidents = await db.securityEvent.findMany({
    where: { category: 'INCIDENT' },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { detail: true, createdAt: true, severity: true },
  })

  return ok({
    services: [
      { name: 'Website', status: 'operational' },
      { name: 'QR resolution', status: map.get('maintenance.mode') === 'true' ? 'degraded' : 'operational' },
      { name: 'Authentication', status: 'operational' },
      { name: 'Notifications', status: 'operational' },
    ],
    maintenance: map.get('maintenance.mode') === 'true',
    message: map.get('status.message') || 'All systems operational',
    incidents: recentIncidents.map((i) => ({ detail: i.detail, at: i.createdAt, severity: i.severity })),
    updatedAt: new Date().toISOString(),
  })
}
