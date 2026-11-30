'use client'

import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  Backpack,
  Baby,
  Bike,
  Building2,
  Cat,
  Check,
  CreditCard,
  Dog,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Luggage,
  Minus,
  Package,
  Plane,
  Plus,
  QrCode,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Siren,
  Star,
  Sticker,
  Truck,
  UserRound,
  Users,
  Car,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState } from '@/components/shared/empty-state'
import { useApi } from '@/lib/use-api'
import { useAppStore, type CartLine } from '@/store/app-store'
import { Reveal, Reveal3D, Tilt3D } from '@/components/shared/reveal'
import { Stagger, StaggerItem, WordReveal } from '@/components/shared/scroll-fx'
import { cn } from '@/lib/utils'

interface DetailField {
  key: string
  label: string
  type: 'text' | 'tel' | 'number' | 'select' | 'textarea' | 'date'
  required?: boolean
  placeholder?: string | null
  help?: string | null
  options?: string[]
}

interface Product {
  id: string
  name: string
  slug: string
  description: string
  category: string
  price: number
  compareAt: number | null
  image: string | null
  icon: string
  features: string[]
  detailsSchema: DetailField[]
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
  dog: Dog,
  cat: Cat,
  bike: Bike,
  bicycle: Bike,
  car: Car,
  luggage: Luggage,
  plane: Plane,
  'key-round': KeyRound,
  sticker: Sticker,
  'graduation-cap': GraduationCap,
  'credit-card': CreditCard,
  'id-card': CreditCard,
  'scan-line': ScanLine,
  'qr-code': QrCode,
}

/** Shared with the navbar cart so stored icon names resolve identically. */
export function ProductIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (name && ICONS[name]) || Package
  return <Icon className={className} />
}

const CATEGORY_FILTERS = [
  { key: 'ALL', label: 'All', match: () => true },
  { key: 'PERSONAL', label: 'Personal', match: (c: string) => c === 'PERSONAL' },
  { key: 'LOST_ITEM', label: 'Everyday carry', match: (c: string) => c === 'LOST_ITEM' },
  { key: 'FAMILY', label: 'Family', match: (c: string) => ['FAMILY', 'SENIOR'].includes(c) },
  { key: 'CHILD', label: 'Kids', match: (c: string) => c === 'CHILD' },
  { key: 'EMERGENCY', label: 'Emergency', match: (c: string) => c === 'EMERGENCY_CARD' },
  { key: 'CUSTOM', label: 'Organisations', match: (c: string) => c === 'CUSTOM' },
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

/** Per-category accent for the illustrated product tiles (vivid, not washed-out). */
const TILE_ACCENTS: Record<string, { grad: string; icon: string; badge: string }> = {
  PERSONAL: {
    grad: 'from-white via-violet/10 to-violet/25',
    icon: 'text-violet',
    badge: 'shadow-[0_16px_32px_-14px_rgba(124,92,255,0.55)]',
  },
  LOST_ITEM: {
    grad: 'from-white via-brand/10 to-brand/25',
    icon: 'text-brand-strong',
    badge: 'shadow-[0_16px_32px_-14px_rgba(18,184,166,0.6)]',
  },
  FAMILY: {
    grad: 'from-white via-cyan/12 to-cyan/28',
    icon: 'text-cyan',
    badge: 'shadow-[0_16px_32px_-14px_rgba(69,203,232,0.55)]',
  },
  SENIOR: {
    grad: 'from-white via-gold/12 to-gold/28',
    icon: 'text-warn',
    badge: 'shadow-[0_16px_32px_-14px_rgba(245,166,35,0.5)]',
  },
  EMERGENCY_CARD: {
    grad: 'from-white via-coral/10 to-coral/25',
    icon: 'text-coral',
    badge: 'shadow-[0_16px_32px_-14px_rgba(255,122,89,0.55)]',
  },
  CHILD: {
    grad: 'from-white via-gold/12 to-gold/28',
    icon: 'text-warn',
    badge: 'shadow-[0_16px_32px_-14px_rgba(245,166,35,0.5)]',
  },
  CUSTOM: {
    grad: 'from-white via-warn/10 to-warn/25',
    icon: 'text-warn',
    badge: 'shadow-[0_16px_32px_-14px_rgba(245,166,35,0.5)]',
  },
}
const DEFAULT_TILE = TILE_ACCENTS.LOST_ITEM

function discountPct(product: Product): number {
  if (!product.compareAt || product.compareAt <= product.price) return 0
  return Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
}

function ProductImage({
  product,
  iconClassName,
}: {
  product: Product
  iconClassName?: string
}) {
  if (product.image) {
    return (
      <img
        src={product.image}
        alt={product.name}
        loading="lazy"
        className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    )
  }
  const accent = TILE_ACCENTS[product.category] ?? DEFAULT_TILE
  return (
    <div
      className={cn(
        'relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br transition-transform duration-300 group-hover:scale-105',
        accent.grad,
      )}
    >
      {/* Faint blueprint grid so tiles read as engineered, not empty */}
      <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden="true" />
      <span
        className={cn(
          'relative flex size-20 items-center justify-center rounded-2xl bg-white ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-105',
          accent.badge,
        )}
      >
        <ProductIcon
          name={product.icon}
          className={cn('size-12', accent.icon, iconClassName)}
        />
      </span>
      <span className="relative mt-3.5 text-[10px] font-bold uppercase tracking-[0.22em] text-ink-soft/70">
        QRSafe
      </span>
    </div>
  )
}

function PriceBlock({ product, size = 'md' }: { product: Product; size?: 'md' | 'lg' }) {
  const pct = discountPct(product)
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span
        className={cn(
          'font-display font-bold tracking-tight text-ink',
          size === 'lg' ? 'text-2xl' : 'text-lg',
        )}
      >
        {inr(product.price)}
      </span>
      {product.compareAt && product.compareAt > product.price && (
        <span className={cn('text-ink-soft line-through', size === 'lg' ? 'text-sm' : 'text-xs')}>
          {inr(product.compareAt)}
        </span>
      )}
      {pct > 0 && (
        <span className="rounded-md bg-good/10 px-1.5 py-0.5 text-[11px] font-bold text-good transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110">
          {pct}% OFF
        </span>
      )}
    </div>
  )
}

function CategoryTag({ category }: { category: string }) {
  const STYLES: Record<string, string> = {
    PERSONAL: 'bg-violet/12 text-violet border-violet/25',
    LOST_ITEM: 'bg-brand/12 text-brand-strong border-brand/25',
    FAMILY: 'bg-cyan/15 text-cyan border-cyan/30',
    EMERGENCY_CARD: 'bg-danger-soft/12 text-danger-soft border-danger-soft/25',
    SENIOR: 'bg-gold/18 text-amber-600 border-gold/35',
    CHILD: 'bg-coral/12 text-coral border-coral/25',
    CUSTOM: 'bg-royal/12 text-royal border-royal/25',
  }
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]',
        STYLES[category] ?? 'bg-mint text-brand-strong border-brand/25',
      )}
    >
      {CATEGORY_LABELS[category] ?? category}
    </span>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-[11px] font-medium text-danger-soft">
      {message}
    </p>
  )
}

export default function ProductEcosystem() {
  const { data, error, loading, refresh } = useApi<ProductsData>('/api/public/products')
  const [filter, setFilter] = useState<(typeof CATEGORY_FILTERS)[number]['key']>('ALL')
  const [active, setActive] = useState<Product | null>(null)

  const products = data?.products ?? []
  const commerceEnabled = !!data?.commerceEnabled
  const visible = useMemo(() => {
    const f = CATEGORY_FILTERS.find((x) => x.key === filter) ?? CATEGORY_FILTERS[0]
    return products.filter((p) => f.match(p.category))
  }, [products, filter])

  return (
    <section id="products" className="aurora-mesh scroll-mt-24 bg-secondary/40">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal3D className="max-w-2xl">
          <span className="inline-flex items-center rounded-full border border-brand/25 bg-mint px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-strong">
            QRSafe Store
          </span>
          <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
            <span className="text-ink">
              <WordReveal text="Everything you carry," />
            </span>{' '}
            <span className="text-gradient-teal">
              <WordReveal text="protected." delay={0.18} />
            </span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft">
            Physical QR tags paired with digital privacy controls. Pick a product,
            customise it, and check out in minutes - every order ships with access
            to the full QRSafe platform.
          </p>
        </Reveal3D>

        {/* Trust strip: shipping / returns / checkout reassurance */}
        <Reveal delay={0.06} className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-mint px-3.5 py-1.5 text-xs font-semibold text-brand-strong">
              <Truck className="size-3.5" aria-hidden="true" />
              Free shipping
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-soft">
              <RotateCcw className="size-3.5 text-brand-strong" aria-hidden="true" />
              Easy returns
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-soft">
              <ShieldCheck className="size-3.5 text-brand-strong" aria-hidden="true" />
              Secure checkout
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mt-3">
          <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-medium text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <Package className="size-3.5 text-brand-strong" />
              {products.length} products
            </span>
            <span className="h-1 w-1 rounded-full bg-line" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Star className="size-3.5 fill-warn text-warn" />
              4.8 loved by families
            </span>
            <span className="h-1 w-1 rounded-full bg-line" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-3.5 text-brand-strong" />
              Ships across India
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.12} className="mt-8 flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={cn(
                'inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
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
            <Stagger
              key={filter}
              gap={0.06}
              className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-4"
            >
              {visible.map((product, i) => (
                <StaggerItem key={product.id} y={30} className="h-full">
                  <ProductCard
                    product={product}
                    bestseller={i === 0}
                    commerceEnabled={commerceEnabled}
                    onSelect={() => setActive(product)}
                  />
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      </div>

      {active && (
        <ProductDialog
          product={active}
          commerceEnabled={commerceEnabled}
          onClose={() => setActive(null)}
        />
      )}
    </section>
  )
}

function LoadingGrid() {
  return (
    <div
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-4"
      aria-live="polite"
      aria-busy="true"
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="min-h-[300px] rounded-2xl border border-line bg-white"
        >
          <div className="shimmer m-3 aspect-square rounded-xl bg-gradient-to-br from-white via-brand/10 to-brand/20" />
          <div className="space-y-2 px-4 pb-4">
            <div className="shimmer h-3 w-1/3 rounded bg-secondary" />
            <div className="shimmer h-3.5 w-3/4 rounded bg-secondary" />
            <div className="shimmer h-3 w-1/2 rounded bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  )
}

function ProductCard({
  product,
  bestseller,
  commerceEnabled,
  onSelect,
}: {
  product: Product
  bestseller: boolean
  commerceEnabled: boolean
  onSelect: () => void
}) {
  const outOfStock = product.stock <= 0
  const features = Array.isArray(product.features) ? product.features : []

  return (
    <Tilt3D className="h-full rounded-2xl" max={6}>
      <article className="card-lift group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white">
        <div className="p-3 pb-0">
          <div className="relative overflow-hidden rounded-xl border border-line bg-secondary">
            <ProductImage product={product} />
            {bestseller && (
              <span className="absolute left-2 top-2 z-10 rounded-full bg-night/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                Bestseller
              </span>
            )}
            {outOfStock && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/65">
                <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
                  Out of stock
                </span>
              </div>
            )}
          </div>
        </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <CategoryTag category={product.category} />
        <h3 className="font-display line-clamp-2 text-sm font-semibold leading-snug tracking-tight text-ink">
          {product.name}
        </h3>
        <ul className="space-y-1">
          {features.slice(0, 2).map((f) => (
            <li key={f} className="flex items-start gap-1.5 text-xs text-ink-soft">
              <Check className="mt-0.5 size-3 shrink-0 text-good" />
              <span className="line-clamp-1">{f}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          {product.stock > 0 && product.stock < 20 && (
            <span className="text-[11px] font-medium text-warn">
              Only {product.stock} left
            </span>
          )}
          {product.includesQrs > 1 && (
            <span className="text-[11px] text-ink-soft">
              Includes {product.includesQrs} QR tags
            </span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-line pt-3">
          <PriceBlock product={product} />
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mint text-brand-strong transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            <ArrowRight className="size-4" />
          </span>
        </div>
      </div>

      {!commerceEnabled && (
        <span className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-full bg-night/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
          Store paused
        </span>
      )}

      <button
        type="button"
        onClick={onSelect}
        className="absolute inset-0 z-20 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="sr-only">
          {product.name} - view details{!commerceEnabled ? ' (store paused)' : ''}
        </span>
      </button>
      </article>
    </Tilt3D>
  )
}

/* ------------------------------------------------------------------ */
/* Product detail popup with schema-driven customisation form          */
/* ------------------------------------------------------------------ */

function ProductDialog({
  product,
  commerceEnabled,
  onClose,
}: {
  product: Product
  commerceEnabled: boolean
  onClose: () => void
}) {
  const addToCart = useAppStore((s) => s.addToCart)
  const schema: DetailField[] = Array.isArray(product.detailsSchema)
    ? product.detailsSchema
    : []
  const features = Array.isArray(product.features) ? product.features : []
  const outOfStock = product.stock <= 0
  const maxQty = Math.max(1, Math.min(10, product.stock))

  const [qty, setQty] = useState(1)
  const [details, setDetails] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const [justAdded, setJustAdded] = useState(false)

  const setDetail = (key: string, value: string) => {
    setDetails((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
    setJustAdded(false)
  }

  const filledDetails = (): Record<string, string> => {
    const out: Record<string, string> = {}
    for (const f of schema) {
      const v = (details[f.key] ?? '').trim()
      if (v) out[f.key] = v
    }
    return out
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    for (const f of schema) {
      const v = (details[f.key] ?? '').trim()
      if (f.required && !v) {
        next[f.key] = `${f.label} is required`
        continue
      }
      if (f.type === 'tel' && v && v.replace(/\D/g, '').length < 10) {
        next[f.key] = 'Enter a 10-digit phone number'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const buildLine = (): CartLine => ({
    productId: product.id,
    name: product.name,
    price: product.price,
    qty,
    icon: product.icon || undefined,
    image: product.image ?? undefined,
    details: filledDetails(),
  })

  const handleAdd = () => {
    if (!validate()) return
    addToCart(buildLine())
    setJustAdded(true)
    toast.success(`${product.name} added to cart`)
  }

  const handleBuyNow = () => {
    if (!validate()) return
    addToCart(buildLine())
    onClose()
    toast.success('Added to cart', {
      description: 'Complete checkout from the bag icon in the top navigation.',
    })
  }

  const pct = discountPct(product)
  const customised = Object.keys(filledDetails()).length

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl p-0 sm:max-w-3xl">
        <div className="grid md:grid-cols-[0.9fr_1.1fr]">
          {/* Left: product visual */}
          <div className="flex flex-col gap-4 bg-secondary/60 p-5 md:p-6">
            <div className="relative overflow-hidden rounded-xl border border-line bg-white">
              <ProductImage product={product} iconClassName="size-16" />
              {outOfStock && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/65">
                  <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
                    Out of stock
                  </span>
                </div>
              )}
            </div>
            {product.includesQrs > 1 && (
              <p className="text-xs text-ink-soft">
                Includes {product.includesQrs} QR tags in the box.
              </p>
            )}
          </div>

          {/* Right: details + customisation */}
          <div className="flex flex-col gap-4 p-5 md:p-6">
            <div>
              <CategoryTag category={product.category} />
              <DialogTitle className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-ink">
                {product.name}
              </DialogTitle>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                    outOfStock
                      ? 'bg-danger-soft/10 text-danger-soft'
                      : 'bg-good/10 text-good',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      outOfStock ? 'bg-danger-soft' : 'bg-good',
                    )}
                  />
                  {outOfStock ? 'Out of stock' : `In stock${product.stock < 20 ? ` - only ${product.stock} left` : ''}`}
                </span>
                {!commerceEnabled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warn/10 px-2.5 py-1 text-[11px] font-semibold text-warn">
                    Store paused
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink">
                  <Truck className="size-3.5 text-brand-strong" />
                  Free shipping
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink">
                  <ShieldCheck className="size-3.5 text-brand-strong" />
                  Secure QR
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink">
                  <BadgeCheck className="size-3.5 text-brand-strong" />
                  Quality checked
                </span>
              </div>
            </div>

            <PriceBlock product={product} size="lg" />
            {pct > 0 && product.compareAt && (
              <p className="-mt-2 text-[11px] font-medium text-good">
                You save {inr(product.compareAt - product.price)}
              </p>
            )}

            <DialogDescription className="text-sm leading-relaxed text-ink-soft">
              {product.description}
            </DialogDescription>

            {features.length > 0 && (
              <ul className="space-y-1.5">
                {features.slice(0, 5).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-ink">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-good" />
                    {f}
                  </li>
                ))}
              </ul>
            )}

            {schema.length > 0 && (
              <div className="space-y-3 rounded-xl border border-line p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                  Customise
                  {customised > 0 && (
                    <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-brand-strong">
                      {customised} field{customised === 1 ? '' : 's'} filled
                    </span>
                  )}
                </p>
                {schema.map((field) => (
                  <DetailInput
                    key={field.key}
                    field={field}
                    idBase="pd"
                    value={details[field.key] ?? ''}
                    error={errors[field.key]}
                    onChange={(v) => setDetail(field.key, v)}
                  />
                ))}
              </div>
            )}

            <div className="mt-auto flex items-center justify-between rounded-xl border border-line bg-secondary/60 px-3 py-2.5">
              <div className="flex items-center gap-1 rounded-lg border border-line bg-white px-1 py-0.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-ink-soft hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-semibold text-ink">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-ink-soft hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  disabled={qty >= maxQty}
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
              <div className="text-right">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  Total
                </span>
                <span className="font-display text-lg font-bold tracking-tight text-ink">
                  {inr(product.price * qty)}
                </span>
              </div>
            </div>

            {outOfStock ? (
              <p className="rounded-xl border border-dashed border-line px-3 py-2.5 text-center text-xs font-medium text-ink-soft">
                Currently unavailable - check back soon.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  className="h-11 rounded-xl bg-brand text-white hover:bg-brand-strong"
                  onClick={handleAdd}
                  disabled={!commerceEnabled}
                >
                  {justAdded ? (
                    <>
                      <Check className="size-4" />
                      Added
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" />
                      Add to cart
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="h-11 rounded-xl border-brand/50 text-brand-strong hover:bg-mint"
                  onClick={handleBuyNow}
                  disabled={!commerceEnabled}
                >
                  Buy now
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            )}
            {!outOfStock && !commerceEnabled && (
              <p className="text-center text-[11px] text-ink-soft">
                The store is temporarily paused - ordering opens again shortly.
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Renders one schema field with label, required marker, help and error. */
function DetailInput({
  field,
  value,
  error,
  onChange,
  idBase,
}: {
  field: DetailField
  value: string
  error?: string
  onChange: (v: string) => void
  idBase: string
}) {
  const id = `${idBase}-${field.key}`
  const inputType =
    field.type === 'tel'
      ? 'tel'
      : field.type === 'number'
        ? 'number'
        : field.type === 'date'
          ? 'date'
          : 'text'

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-ink">
        {field.label}
        {field.required && <span className="text-danger-soft"> *</span>}
      </Label>
      {field.type === 'select' ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger
            id={id}
            className="h-11 w-full rounded-xl bg-white data-[placeholder]:text-ink-soft"
          >
            <SelectValue
              placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`}
            />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            {(field.options ?? []).map((opt) => (
              <SelectItem key={opt} value={opt} className="rounded-lg">
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.type === 'textarea' ? (
        <Textarea
          id={id}
          rows={3}
          className="min-h-20 rounded-xl bg-white"
          placeholder={field.placeholder || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={inputType}
          className="h-11 rounded-xl bg-white"
          inputMode={field.type === 'number' ? 'numeric' : field.type === 'tel' ? 'tel' : undefined}
          placeholder={field.placeholder || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error ? (
        <FieldError message={error} />
      ) : (
        field.help && <p className="text-[11px] text-ink-soft">{field.help}</p>
      )}
    </div>
  )
}
