import { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'
import { audit } from '@/lib/audit'

export async function GET(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_VIEW)
  if (error) return error
  const products = await db.product.findMany({ orderBy: { sortOrder: 'asc' } })
  return ok({ products: products.map((p) => ({ ...p, features: JSON.parse(p.features || '[]') })) })
}

const CREATE = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(500),
  category: z.enum(['PERSONAL', 'LOST_ITEM', 'FAMILY', 'EMERGENCY_CARD', 'SENIOR', 'CHILD', 'CUSTOM']),
  price: z.number().int().min(0).max(10_000_000),
  compareAt: z.number().int().min(0).max(10_000_000).nullable().optional(),
  icon: z.string().max(30).optional(),
  features: z.array(z.string().max(80)).max(8).optional().default([]),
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
      icon: d.icon || 'qr-code',
      features: JSON.stringify(d.features),
      active: d.active,
      stock: d.stock,
      includesQrs: d.includesQrs,
    },
  })
  await audit({ actor: admin, action: 'PRODUCT_CREATED', target: product.name, detail: { price: product.price } })
  return ok({ product: { ...product, features: JSON.parse(product.features) } }, 201)
}

const PATCH_SCHEMA = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().min(4).max(500).optional(),
  price: z.number().int().min(0).optional(),
  compareAt: z.number().int().min(0).nullable().optional(),
  icon: z.string().max(30).optional(),
  features: z.array(z.string().max(80)).max(8).optional(),
  active: z.boolean().optional(),
  stock: z.number().int().min(0).optional(),
  sortOrder: z.number().int().optional(),
})

export async function PATCH(req: NextRequest) {
  const { admin, error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_MANAGE)
  if (error) return error
  const parsed = await parseBody(req, PATCH_SCHEMA)
  if (parsed.error) return parsed.error
  const { id, features, ...rest } = parsed.data
  const product = await db.product.findUnique({ where: { id } })
  if (!product) return fail('Product not found', 404)

  const data: Record<string, unknown> = { ...rest }
  if (features) data.features = JSON.stringify(features)
  const updated = await db.product.update({ where: { id }, data })
  await audit({ actor: admin, action: 'PRODUCT_UPDATED', target: updated.name, detail: rest as Record<string, unknown> })
  return ok({ product: { ...updated, features: JSON.parse(updated.features) } })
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
