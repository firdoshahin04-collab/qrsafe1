import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

/** Ticket detail + customer replies. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const ticket = await db.supportTicket.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: 'asc' } } } })
  if (!ticket || ticket.userId !== user.id) return fail('Ticket not found', 404)
  return ok({ ticket })
}

const REPLY = z.object({ content: z.string().trim().min(1).max(2000) })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const ticket = await db.supportTicket.findUnique({ where: { id } })
  if (!ticket || ticket.userId !== user.id) return fail('Ticket not found', 404)

  const parsed = await parseBody(req, REPLY)
  if (parsed.error) return parsed.error
  const msg = await db.ticketMessage.create({
    data: { ticketId: ticket.id, senderType: 'CUSTOMER', senderName: user.name, content: parsed.data.content },
  })
  if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') {
    await db.supportTicket.update({ where: { id: ticket.id }, data: { status: 'OPEN' } })
  }
  return ok({ message: msg }, 201)
}
