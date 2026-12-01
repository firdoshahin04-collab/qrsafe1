import { db } from '@/lib/db'
import { ok } from '@/lib/api'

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

/** Defensive parse of a product's detailsSchema JSON into normalized DetailField entries. */
export function parseDetailFields(raw: string | null | undefined): DetailField[] {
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

/** Defensive parse of a product's images JSON into a clean URL/data-URL list. */
export function parseProductImages(raw: string | null | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((v): v is string => typeof v === 'string' && v.length > 4).slice(0, 8)
  } catch {
    return []
  }
}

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
      image: true,
      images: true,
      icon: true,
      features: true,
      detailsSchema: true,
      includesQrs: true,
      stock: true,
    },
  })
  const commerceEnabled = (await db.systemSetting.findUnique({ where: { key: 'commerce.enabled' } }))?.value !== 'false'
  return ok({
    products: products.map((p) => ({
      ...p,
      features: JSON.parse(p.features || '[]'),
      detailsSchema: parseDetailFields(p.detailsSchema),
      images: parseProductImages(p.images),
    })),
    commerceEnabled,
  })
}
