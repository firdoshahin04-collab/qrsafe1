import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard, requireUser } from '@/lib/api'
import { randomRef } from '@/lib/crypto'

const CREATE = z.object({
  subject: z.string().trim().min(4).max(140),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal('')),
  message: z.string().trim().min(5).max(2000),
  category: z.string().max(40).optional(),
})

/** Create a support ticket. Works for visitors (contact form) and customers. */
export async function POST(req: NextRequest) {
  const limited = guard('support', 6, 15 * 60 * 1000, req)
  if (limited) return limited

  const { user } = await requireUser(req)
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const d = parsed.data
  const email = user?.email || d.email
  if (!email) return fail('Email is required', 422)

  const ticket = await db.supportTicket.create({
    data: {
      ref: randomRef('TKT'),
      userId: user?.id ?? null,
      email,
      subject: d.subject,
      category: d.category || 'GENERAL',
      messages: { create: { senderType: user ? 'CUSTOMER' : 'CUSTOMER', senderName: user?.name ?? 'Website visitor', content: d.message } },
    },
  })
  return ok({ ticket: { ref: ticket.ref, id: ticket.id, status: ticket.status } }, 201)
}

/** List the signed-in customer's tickets. */
export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const tickets = await db.supportTicket.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  })
  return ok({ tickets })
}
