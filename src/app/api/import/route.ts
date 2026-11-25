import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireUser } from '@/lib/api'

const IMPORT_SCHEMA = z.object({
  rows: z.array(z.object({
    name: z.string().trim().max(80),
    category: z.string().trim().max(40).default('other'),
    serialNumber: z.string().trim().max(80).optional().or(z.literal('')),
    internalRef: z.string().trim().max(80).optional().or(z.literal('')),
    color: z.string().trim().max(40).optional().or(z.literal('')),
    model: z.string().trim().max(80).optional().or(z.literal('')),
  })).min(1).max(200),
})

/**
 * Feature 03: bulk import (client parses CSV/XLSX and posts normalized rows).
 * Imported items never auto-publish any public field (Section 8 rule).
 */
export async function POST(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const parsed = await parseBody(req, IMPORT_SCHEMA)
  if (parsed.error) return parsed.error

  const errors: Array<{ row: number; reason: string }> = []
  const existing = await db.item.findMany({ where: { ownerId: user.id }, select: { name: true, serialNumber: true, internalRef: true } })
  const seenNames = new Set(existing.map((e) => e.name.toLowerCase()))
  const seenSerials = new Set(existing.map((e) => e.serialNumber).filter(Boolean) as string[])
  const seenRefs = new Set(existing.map((e) => e.internalRef).filter(Boolean) as string[])

  let imported = 0
  let skipped = 0
  const warnings: string[] = []

  for (let i = 0; i < parsed.data.rows.length; i++) {
    const row = parsed.data.rows[i]
    if (!row.name || row.name.length < 2) {
      errors.push({ row: i + 1, reason: 'Item name missing or too short' })
      continue
    }
    const nameKey = row.name.toLowerCase()
    if (seenNames.has(nameKey)) {
      warnings.push(`Row ${i + 1}: duplicate name "${row.name}" - skipped`)
      skipped++
      continue
    }
    if (row.serialNumber && seenSerials.has(row.serialNumber)) {
      warnings.push(`Row ${i + 1}: serial number already registered - imported anyway, review suggested`)
    }
    await db.item.create({
      data: {
        ownerId: user.id,
        name: row.name,
        category: row.category || 'other',
        serialNumber: row.serialNumber || null,
        internalRef: row.internalRef || null,
        color: row.color || null,
        model: row.model || null,
      },
    })
    seenNames.add(nameKey)
    if (row.serialNumber) seenSerials.add(row.serialNumber)
    if (row.internalRef) seenRefs.add(row.internalRef)
    imported++
  }

  await db.importJob.create({
    data: {
      ownerId: user.id,
      filename: 'client-import',
      total: parsed.data.rows.length,
      imported,
      skipped,
      errors: JSON.stringify(errors),
      status: 'DONE',
    },
  })

  return ok({ imported, skipped, warnings, errors })
}

export async function GET(req: NextRequest) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const jobs = await db.importJob.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: 'desc' }, take: 10 })
  return ok({ jobs })
}
