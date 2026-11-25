'use client'

import { useMemo, useState } from 'react'
import { Check, Plus, QrCode } from 'lucide-react'
import {
  Backpack,
  Baby,
  Building2,
  HeartHandshake,
  Package,
  Siren,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/empty-state'
import { useApi } from '@/lib/use-api'
import { useAppStore } from '@/store/app-store'
import { Reveal } from '@/components/shared/reveal'
import { cn } from '@/lib/utils'

interface Product {
  id: string
  name: string
  slug: string
  description: string
  category: string
  price: number
  compareAt: number | null
  icon: string
  features: string[]
  includesQrs: number
  stock: number
}

interface ProductsData {
  products: Product[]
  commerceEnabled: boolean
}

const inr = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`

const ICONS: Record<string, LucideIcon> = {
  'user-round': UserRound,
  backpack: Backpack,
  users: Users,
  siren: Siren,
  'heart-handshake': HeartHandshake,
  baby: Baby,
  'building-2': Building2,
}

function ProductIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Package
  return <Icon className={className} />
}

const CATEGORY_FILTERS = [
  { key: 'ALL', label: 'All', match: () => true },
  {
    key: 'PERSONAL',
    label: 'Personal',
    match: (c: string) => ['PERSONAL', 'LOST_ITEM', 'CUSTOM'].includes(c),
  },
  {
    key: 'FAMILY',
    label: 'Family',
    match: (c: string) => ['FAMILY', 'SENIOR', 'CHILD'].includes(c),
  },
  { key: 'EMERGENCY', label: 'Emergency', match: (c: string) => c === 'EMERGENCY_CARD' },
] as const

const CATEGORY_LABELS: Record<string, string> = {
  PERSONAL: 'Personal',
  LOST_ITEM: 'Lost & found',
  FAMILY: 'Family',
  EMERGENCY_CARD: 'Emergency',
  SENIOR: 'Seniors',
  CHILD: 'Children',
  CUSTOM: 'Organisations',
}

export default function ProductEcosystem() {
  const { data, error, loading, refresh } = useApi<ProductsData>('/api/public/products')
  const [filter, setFilter] = useState<(typeof CATEGORY_FILTERS)[number]['key']>('ALL')

  const products = data?.products ?? []
  const visible = useMemo(() => {
    const f = CATEGORY_FILTERS.find((x) => x.key === filter) ?? CATEGORY_FILTERS[0]
    return products.filter((p) => f.match(p.category))
  }, [products, filter])

  return (
    <section id="products" className="scroll-mt-24">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal className="max-w-2xl">
          <span className="inline-flex items-center rounded-full border border-brand/25 bg-mint px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-strong">
            Products
          </span>
          <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            One identity for everything you carry.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft">
            Physical QR tags paired with digital privacy controls. Every product
            ships with access to the full QRSafe platform.
          </p>
        </Reveal>

        <Reveal delay={0.1} className="mt-8 flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={cn(
                'inline-flex h-11 items-center rounded-full border px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                filter === f.key
                  ? 'border-brand bg-brand text-white shadow-[0_10px_22px_-12px_rgba(18,184,166,0.9)]'
                  : 'border-line bg-white text-ink-soft hover:border-brand/40 hover:text-ink',
              )}
            >
              {f.label}
            </button>
          ))}
        </Reveal>

        <div className="mt-10">
          {loading && <LoadingGrid />}
          {!loading && error && (
            <EmptyState
              icon={<QrCode className="size-5" />}
              title="Products could not be loaded"
              description={error}
              action={
                <Button variant="outline" className="h-11" onClick={refresh}>
                  Try again
                </Button>
              }
            />
          )}
          {!loading && !error && visible.length === 0 && (
            <EmptyState
              icon={<Package className="size-5" />}
              title="No products in this category yet"
              description="Try another filter - new identity kits are added regularly."
            />
          )}
          {!loading && !error && visible.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((product, i) =>
                i === 0 ? (
                  <Reveal
                    key={product.id}
                    className="sm:col-span-2"
                  >
                    <FeatureCard product={product} commerceEnabled={!!data?.commerceEnabled} />
                  </Reveal>
                ) : (
                  <Reveal key={product.id} delay={0.05 * Math.min(i, 4)}>
                    <StandardCard product={product} commerceEnabled={!!data?.commerceEnabled} />
                  </Reveal>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function LoadingGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite" aria-busy="true">
      <div className="shimmer min-h-[280px] rounded-2xl border border-line bg-white sm:col-span-2" />
      <div className="shimmer min-h-[280px] rounded-2xl border border-line bg-white" />
      <div className="shimmer min-h-[280px] rounded-2xl border border-line bg-white" />
    </div>
  )
}

function AddToCartButton({
  product,
  commerceEnabled,
  full,
}: {
  product: Product
  commerceEnabled: boolean
  full?: boolean
}) {
  const addToCart = useAppStore((s) => s.addToCart)
  const outOfStock = product.stock <= 0

  return (
    <Button
      className={cn(
        'h-11 rounded-xl bg-brand text-white hover:bg-brand-strong',
        full && 'w-full',
      )}
      disabled={!commerceEnabled || outOfStock}
      onClick={() => {
        addToCart({
          productId: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
          icon: product.icon,
        })
        toast.success(`${product.name} added to cart`)
      }}
    >
      <Plus className="size-4" />
      {outOfStock ? 'Out of stock' : 'Add to Cart'}
    </Button>
  )
}

function Price({ product }: { product: Product }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="font-display text-xl font-bold tracking-tight text-ink">
        {inr(product.price)}
      </span>
      {product.compareAt && product.compareAt > product.price && (
        <span className="text-sm text-ink-soft line-through">{inr(product.compareAt)}</span>
      )}
    </div>
  )
}

function CategoryTag({ category }: { category: string }) {
  return (
    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-strong">
      {CATEGORY_LABELS[category] ?? category}
    </span>
  )
}

function FeatureCard({
  product,
  commerceEnabled,
}: {
  product: Product
  commerceEnabled: boolean
}) {
  return (
    <article className="card-lift group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white">
      <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-bl-[3rem] bg-mint/70" />
      <div className="relative flex flex-1 flex-col gap-6 p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-8">
        <div className="flex flex-col items-start gap-4 sm:w-48 sm:shrink-0">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-brand-strong">
            <ProductIcon name={product.icon} className="size-7" />
          </span>
          <div>
            <CategoryTag category={product.category} />
            <h3 className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-ink">
              {product.name}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-foreground">
            Start here
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-sm leading-relaxed text-ink-soft">{product.description}</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {product.features.slice(0, 4).map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-ink">
                <Check className="mt-0.5 size-4 shrink-0 text-good" />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <div>
              <Price product={product} />
              {product.includesQrs > 1 && (
                <p className="mt-0.5 text-[11px] font-medium text-ink-soft">
                  Includes {product.includesQrs} QR tags
                </p>
              )}
            </div>
            <AddToCartButton product={product} commerceEnabled={commerceEnabled} />
          </div>
        </div>
      </div>
    </article>
  )
}

function StandardCard({
  product,
  commerceEnabled,
}: {
  product: Product
  commerceEnabled: boolean
}) {
  return (
    <article className="card-lift flex h-full flex-col rounded-2xl border border-line bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-brand-strong">
          <ProductIcon name={product.icon} className="size-5" />
        </span>
        {product.compareAt && product.compareAt > product.price && (
          <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-accent-foreground">
            Save {inr(product.compareAt - product.price)}
          </span>
        )}
      </div>
      <div className="mt-4">
        <CategoryTag category={product.category} />
        <h3 className="font-display mt-1.5 text-lg font-semibold tracking-tight text-ink">
          {product.name}
        </h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{product.description}</p>
      <ul className="mt-4 space-y-1.5">
        {product.features.slice(0, 3).map((f) => (
          <li key={f} className="flex items-start gap-2 text-[13px] text-ink">
            <Check className="mt-0.5 size-3.5 shrink-0 text-good" />
            {f}
          </li>
        ))}
      </ul>
      <div className="flex-1" aria-hidden="true" />
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
        <Price product={product} />
        <AddToCartButton product={product} commerceEnabled={commerceEnabled} />
      </div>
    </article>
  )
}
