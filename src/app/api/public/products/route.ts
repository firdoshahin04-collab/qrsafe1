import { db } from '@/lib/db'
import { ok } from '@/lib/api'

/** Public product catalogue - admin configurable, never hardcoded in UI. */
export async function GET() {
  const products = await db.product.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      category: true,
      price: true,
      compareAt: true,
      icon: true,
      features: true,
      includesQrs: true,
      stock: true,
    },
  })
  const commerceEnabled = (await db.systemSetting.findUnique({ where: { key: 'commerce.enabled' } }))?.value !== 'false'
  return ok({
    products: products.map((p) => ({ ...p, features: JSON.parse(p.features || '[]') })),
    commerceEnabled,
  })
}
