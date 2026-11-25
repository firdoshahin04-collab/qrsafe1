import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, guard } from '@/lib/api'
import { sha256, randomRef } from '@/lib/crypto'
import { notify } from '@/lib/notify'

const schema = z.object({
  token: z.string().min(8).max(120),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
  placeFound: z.string().trim().max(200).optional().or(z.literal('')),
  foundAt: z.string().datetime().optional(),
  reporterContact: z.string().trim().max(120).optional().or(z.literal('')),
  photo: z.string().max(300_000).optional().or(z.literal('')), // data URL, size-validated
})

/** Public found-item report - no registration required, rate limited. */
export async function POST(req: NextRequest) {
  const limited = guard('found-report', 5, 30 * 60 * 1000, req)
  if (limited) return limited

  const parsed = await parseBody(req, schema)
  if (parsed.error) return parsed.error
  const { token, message, placeFound, foundAt, reporterContact, photo } = parsed.data

  const qr = await db.qrIdentity.findUnique({ where: { tokenHash: sha256(token) }, include: { owner: true } })
  if (!qr || qr.status !== 'ACTIVE' || qr.owner.status !== 'ACTIVE') {
    // do not leak status differences to anonymous finders
    return fail('This QR code could not be recognised.', 404)
  }

  let actions: Record<string, boolean> = {}
  try {
    actions = JSON.parse(qr.contactActions || '{}')
  } catch {}
  if (actions.foundReport === false) {
    return fail('The owner has disabled found reports for this identity.', 403)
  }

  const report = await db.foundReport.create({
    data: {
      qrId: qr.id,
      message: message || null,
      placeFound: placeFound || null,
      foundAt: foundAt ? new Date(foundAt) : new Date(),
      photo: photo || null,
      reporterContact: reporterContact || null,
    },
  })

  const kase = await db.recoveryCase.create({
    data: {
      ref: randomRef('CASE'),
      qrId: qr.id,
      foundReportId: report.id,
      status: 'NEW',
      timeline: JSON.stringify([{ at: new Date().toISOString(), event: 'FOUND_REPORT', note: 'Finder submitted a report' }]),
    },
  })

  await notify({
    userId: qr.ownerId,
    type: 'FOUND_REPORT',
    title: 'New found report',
    body: `Someone reported finding the item linked to ${qr.name} (${qr.ref}). Open Lost & Found to respond.`,
    link: 'lost-found',
  })

  return ok({ submitted: true, caseRef: kase.ref })
}
