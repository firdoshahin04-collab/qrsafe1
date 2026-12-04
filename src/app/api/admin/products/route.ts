import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

export type DetailFieldType = 'text' | 'tel' | 'number' | 'select' | 'textarea' | 'date'

export interface DetailField {
  key: string
  label: string
  type: DetailFieldType
  required?: boolean
  placeholder?: string | null
  help?: string | null
  options?: string[]
}

const FIELD_TYPES: DetailFieldType[] = ['text', 'tel', 'number', 'select', 'textarea', 'date']

/** Parse the stored gallery JSON into a clean list of image sources. */
function parseProductImages(raw: string | null | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((v): v is string => typeof v === 'string' && v.length > 4).slice(0, 8)
  } catch {
    return []
  }
}

/** Defensive parse of a product's detailsSchema JSON into normalized DetailField entries. */
function parseDetailFields(raw: string | null | undefined): DetailField[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((f): f is Record<string, unknown> => typeof f === 'object' && f !== null && !Array.isArray(f))
      .filter((f) => typeof f.key === 'string' && f.key.length > 0 && typeof f.label === 'string')
      .map((f) => ({
        key: f.key as string,
        label: f.label as string,
        type: FIELD_TYPES.includes(f.type as DetailFieldType) ? (f.type as DetailFieldType) : 'text',
        ...(f.required === true ? { required: true } : {}),
        ...(typeof f.placeholder === 'string' && f.placeholder.length > 0 ? { placeholder: f.placeholder } : {}),
        ...(typeof f.help === 'string' && f.help.length > 0 ? { help: f.help } : {}),
        ...(Array.isArray(f.options) && f.options.length > 0
          ? { options: f.options.filter((o): o is string => typeof o === 'string') }
          : {}),
      }))
  } catch {
    return []
  }
}

/** Customization form field definition stored per product as detailsSchema JSON. */
const DETAIL_FIELD = z
  .object({
    key: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, 'Use letters, digits and underscores (no leading digit)').max(40),
    label: z.string().trim().min(2).max(80),
    type: z.enum(['text', 'tel', 'number', 'select', 'textarea', 'date']),
    required: z.boolean().optional(),
    placeholder: z.string().max(120).optional(),
    help: z.string().max(160).optional(),
    options: z.array(z.string().max(60)).max(30).optional(),
  })
  .refine((f) => f.type !== 'select' || (Array.isArray(f.options) && f.options.length >= 1), {
    message: 'Select fields need at least one option',
    path: ['options'],
  })

const DETAILS_SCHEMA = z.array(DETAIL_FIELD).max(20, 'A product can have at most 20 detail fields')

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_VIEW)
  if (error) return error
  const products = await db.product.findMany({ orderBy: { sortOrder: 'asc' } })
  return ok({
    products: products.map((p) => ({
      ...p,
      features: JSON.parse(p.features || '[]'),
      detailsSchema: parseDetailFields(p.detailsSchema),
      images: parseProductImages(p.images),
    })),
  })
}

const CREATE = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(500),
  category: z.enum(['PERSONAL', 'LOST_ITEM', 'FAMILY', 'EMERGENCY_CARD', 'SENIOR', 'CHILD', 'CUSTOM']),
  price: z.number().int().min(0).max(10_000_000),
  compareAt: z.number().int().min(0).max(10_000_000).nullable().optional(),
  icon: z.string().max(30).optional(),
  // Accepts null: creating a product without any uploaded photo must not
  // fail validation (owner-reported: "image: expected string, received null").
  image: z.string().max(500000).nullable().optional(),
  images: z.array(z.string().max(600000)).max(8).optional().default([]),
  features: z.array(z.string().max(80)).max(8).optional().default([]),
  detailsSchema: DETAILS_SCHEMA.optional(),
  active: z.boolean().optional().default(true),
  stock: z.number().int().min(0).max(100000).optional().default(999),
  includesQrs: z.number().int().min(0).max(100).optional().default(1),
})

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export async function POST(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, CREATE)
  if (parsed.error) return parsed.error
  const d = parsed.data

  let slug = slugify(d.name)
  if (await db.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`

  const product = await db.product.create({
    data: {
      name: d.name,
      slug,
      description: d.description,
      category: d.category,
      price: d.price,
      compareAt: d.compareAt ?? null,
      image: d.image ?? null,
      images: JSON.stringify(d.images ?? []),
      icon: d.icon || 'qr-code',
      features: JSON.stringify(d.features),
      detailsSchema: JSON.stringify(d.detailsSchema ?? []),
      active: d.active,
      stock: d.stock,
      includesQrs: d.includesQrs,
    },
  })
  await audit({ actor: admin, action: 'PRODUCT_CREATED', target: product.name, detail: { price: product.price } })
  return ok(
    { product: { ...product, features: JSON.parse(product.features), detailsSchema: parseDetailFields(product.detailsSchema), images: parseProductImages(product.images) } },
    201,
  )
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().min(4).max(500).optional(),
  price: z.number().int().min(0).optional(),
  compareAt: z.number().int().min(0).nullable().optional(),
  icon: z.string().max(30).optional(),
  image: z.string().max(500000).nullable().optional(),
  images: z.array(z.string().max(600000)).max(8).optional(),
  features: z.array(z.string().max(80)).max(8).optional(),
  detailsSchema: DETAILS_SCHEMA.optional(),
  active: z.boolean().optional(),
  stock: z.number().int().min(0).max(100000).optional(),
  stockDelta: z.number().int().min(-100000).max(100000).optional(),
  reason: z.string().trim().max(200).optional(),
  sortOrder: z.number().int().optional(),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const { id, features, detailsSchema, image, images, stock, stockDelta, reason, ...rest } = parsed.data
  const product = await db.product.findUnique({ where: { id } })
  if (!product) return fail('Product not found', 404)

  if (stock !== undefined && stockDelta !== undefined) {
    return fail('Provide either stock or stockDelta, not both.', 400)
  }

  let stockTo: number | null = null
  if (stock !== undefined) stockTo = stock
  else if (stockDelta !== undefined) stockTo = Math.max(0, product.stock + stockDelta)

  const updated = await db.product.update({
    where: { id },
    data: {
      ...rest,
      ...(features ? { features: JSON.stringify(features) } : {}),
      ...(detailsSchema ? { detailsSchema: JSON.stringify(detailsSchema) } : {}),
      ...(image !== undefined ? { image } : {}),
      ...(images !== undefined ? { images: JSON.stringify(images) } : {}),
      ...(stockTo !== null ? { stock: stockTo } : {}),
    },
  })

  const detail: Record<string, unknown> = { ...rest }
  if (stockTo !== null) {
    detail.field = 'stock'
    detail.from = product.stock
    detail.to = stockTo
    if (reason) detail.reason = reason
  }
  await audit({ actor: admin, action: 'PRODUCT_UPDATED', target: updated.name, detail })
  return ok({
    product: {
      ...updated,
      features: JSON.parse(updated.features || '[]'),
      detailsSchema: parseDetailFields(updated.detailsSchema),
      images: parseProductImages(updated.images),
    },
  })
}

export async function DELETE(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_MANAGE)
  if (error) return error
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return fail('Missing product id', 400)
  const product = await db.product.findUnique({ where: { id } })
  if (!product) return fail('Product not found', 404)
  // Soft-disable instead of hard delete to preserve order history integrity.
  await db.product.update({ where: { id }, data: { active: false } })
  await audit({ actor: admin, action: 'PRODUCT_DISABLED', target: product.name })
  return ok({ disabled: true })
}
