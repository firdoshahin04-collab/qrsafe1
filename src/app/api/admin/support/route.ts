import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.SUPPORT_VIEW)
  if (error) return error
  const url = new URL(req.url)
  const status = url.searchParams.get('status') || ''
  const tickets = await db.supportTicket.findMany({
    where: status ? { status } : {},
    orderBy: { updatedAt: 'desc' },
    take: 60,
    include: { messages: { orderBy: { createdAt: 'asc' } }, user: { select: { name: true, email: true } } },
  })
  return ok({ tickets })
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  action: z.enum(['reply', 'set_status']),
  content: z.string().trim().max(2000).optional(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.SUPPORT_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const { id, action } = parsed.data

  const ticket = await db.supportTicket.findUnique({ where: { id } })
  if (!ticket) return fail('Ticket not found', 404)

  if (action === 'reply') {
    if (!parsed.data.content) return fail('Reply content is required', 400)
    await db.ticketMessage.create({
      data: { ticketId: ticket.id, senderType: 'SUPPORT', senderName: admin.name, content: parsed.data.content },
    })
    if (ticket.status === 'OPEN') {
      await db.supportTicket.update({ where: { id: ticket.id }, data: { status: 'IN_PROGRESS' } })
    }
    await audit({ actor: admin, action: 'SUPPORT_REPLIED', target: ticket.ref })
    return ok({ replied: true })
  }

  if (action === 'set_status' && parsed.data.status) {
    await db.supportTicket.update({ where: { id: ticket.id }, data: { status: parsed.data.status } })
    await audit({ actor: admin, action: 'SUPPORT_STATUS_UPDATED', target: ticket.ref, detail: { status: parsed.data.status } })
    return ok({ updated: true })
  }

  return fail('Unknown action', 400)
}
