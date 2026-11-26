import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, requireAdmin } from '@/lib/api'
import { PERMISSIONS } from '@/lib/permissions'

/** Admin inventory summary - stock health, low-stock and out-of-stock watchlists. */
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req, PERMISSIONS.PRODUCTS_VIEW)
  if (error) return error

  const raw = (await db.systemSetting.findUnique({ where: { key: 'inventory.lowStockThreshold' } }))?.value
  const parsed = parseInt(raw ?? '', 10)
  const threshold = Number.isNaN(parsed) ? 20 : parsed

  const products = await db.product.findMany({
    select: { id: true, name: true, stock: true, price: true, category: true, active: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  const totalProducts = products.length
  const activeProducts = products.filter((p) => p.active).length
  const outOfStock = products.filter((p) => p.stock === 0).length
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= threshold).length
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0)
  const stockValuePaise = products.reduce((sum, p) => sum + p.stock * p.price, 0)

  const byStockAsc = [...products].sort((a, b) => a.stock - b.stock)

  return ok({
    summary: { totalProducts, activeProducts, outOfStock, lowStock, totalUnits, stockValuePaise, threshold },
    lowStockList: byStockAsc.filter((p) => p.stock <= threshold).slice(0, 20),
    outOfStockList: byStockAsc.filter((p) => p.stock === 0).slice(0, 20),
  })
}
