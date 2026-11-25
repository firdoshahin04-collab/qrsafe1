import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireUser } from '@/lib/api'

/** Lost & Found workspace: lost items, incoming reports, open cases. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error

  const [lostItems, reports, cases] = await Promise.all([
    db.item.findMany({
      where: { ownerId: user.id, state: 'LOST' },
      include: { qr: { select: { id: true, ref: true, name: true, status: true } } },
    }),
    db.foundReport.findMany({
      where: { qr: { ownerId: user.id } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { qr: { select: { name: true, ref: true } }, case: { select: { ref: true, id: true, status: true } } },
    }),
    db.recoveryCase.findMany({
      where: { qr: { ownerId: user.id } },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      include: {
        qr: { select: { name: true, ref: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        _count: { select: { messages: true } },
      },
    }),
  ])

  const counts = {
    lost: lostItems.length,
    openCases: cases.filter((c) => !['RECOVERED', 'CLOSED', 'DISPUTED'].includes(c.status)).length,
    recovered: cases.filter((c) => c.status === 'RECOVERED').length,
    newReports: reports.filter((r) => r.status === 'NEW').length,
  }

  return ok({ lostItems, reports, cases, counts })
}
