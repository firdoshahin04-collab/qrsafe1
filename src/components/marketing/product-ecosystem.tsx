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
import { useDeviceStore } from '@/store/device-store'
import { AuroraBlobs, Reveal, Reveal3D, Tilt3D } from '@/components/shared/reveal'
import { Stagger, StaggerItem, WordReveal } from '@/components/shared/scroll-fx'
import { Counter, PerspectiveGrid } from '@/components/shared/scroll-3d'
import ProductDetailPage from './product-detail'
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
  images?: string[]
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

/** Per-category tint for the illustrated product tiles (subtle, editorial). */
const TILE_ACCENTS: Record<string, { grad: string; icon: string; badge: string }> = {
  PERSONAL: {
    grad: 'bg-violet/10',
    icon: 'text-violet',
    badge: '',
  },
  LOST_ITEM: {
    grad: 'bg-brand/10',
    icon: 'text-brand',
    badge: '',
  },
  FAMILY: {
    grad: 'bg-cyan/10',
    icon: 'text-cyan',
    badge: '',
  },
  SENIOR: {
    grad: 'bg-gold/15',
    icon: 'text-gold',
    badge: '',
  },
  EMERGENCY_CARD: {
    grad: 'bg-coral/10',
    icon: 'text-coral',
    badge: '',
  },
  CHILD: {
    grad: 'bg-gold/15',
    icon: 'text-gold',
    badge: '',
  },
  CUSTOM: {
    grad: 'bg-white/[0.06]',
    icon: 'text-white/70',
    badge: '',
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
        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:aspect-square"
      />
    )
  }
  const accent = TILE_ACCENTS[product.category] ?? DEFAULT_TILE
  return (
    <div
      className={cn(
        'relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105 sm:aspect-square',
        accent.grad,
      )}
    >
      {/* Faint neon blueprint grid so tiles read as engineered, not empty */}
      <div className="fx-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <span
        className={cn(
          'relative flex size-14 items-center justify-center rounded-2xl bg-white/[0.06] ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-105 sm:size-20',
          accent.badge,
        )}
      >
        <ProductIcon
          name={product.icon}
          className={cn('size-8 sm:size-12', accent.icon, iconClassName)}
        />
      </span>
      <span className="relative mt-2.5 text-[9px] font-bold uppercase tracking-[0.22em] text-white/45 sm:mt-3.5 sm:text-[10px]">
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
          'font-display font-bold tracking-tight text-white',
          size === 'lg' ? 'text-2xl' : 'text-lg',
        )}
      >
        {inr(product.price)}
      </span>
      {product.compareAt && product.compareAt > product.price && (
        <span className={cn('text-white/40 line-through', size === 'lg' ? 'text-sm' : 'text-xs')}>
          {inr(product.compareAt)}
        </span>
      )}
      {pct > 0 && (
        <span className="glass-chip neon-teal rounded-full px-2 py-0.5 text-[11px] font-semibold text-brand">
          {pct}% OFF
        </span>
      )}
    </div>
  )
}

function CategoryTag({ category }: { category: string }) {
  const STYLES: Record<string, string> = {
    PERSONAL: 'bg-violet/15 text-violet border-violet/30',
    LOST_ITEM: 'bg-brand/12 text-brand border-brand/25',
    FAMILY: 'bg-cyan/15 text-cyan border-cyan/30',
    EMERGENCY_CARD: 'bg-coral/12 text-coral border-coral/25',
    SENIOR: 'bg-gold/15 text-gold border-gold/30',
    CHILD: 'bg-gold/12 text-gold border-gold/25',
    CUSTOM: 'bg-white/[0.06] text-white/70 border-white/15',
  }
  return (
    <span
      className={cn(
        'glass-chip inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]',
        STYLES[category] ?? 'bg-brand/12 text-brand border-brand/25',
      )}
    >
      {CATEGORY_LABELS[category] ?? category}
    </span>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-[11px] font-medium text-coral">
      {message}
    </p>
  )
}

export default function ProductEcosystem() {
  const { data, error, loading, refresh } = useApi<ProductsData>('/api/public/products')
  const [filter, setFilter] = useState<(typeof CATEGORY_FILTERS)[number]['key']>('ALL')
  // Full-screen Amazon-style product page (opened from a card click).
  const [detail, setDetail] = useState<Product | null>(null)
  // Phones get a clean, flat, fast product grid (Amazon/Flipkart style):
  // no perspective tilt, no scale distortion while scrolling.
  const isMobile = useDeviceStore((s) => s.isMobile)

  const products = data?.products ?? []
  const commerceEnabled = !!data?.commerceEnabled
  const visible = useMemo(() => {
    const f = CATEGORY_FILTERS.find((x) => x.key === filter) ?? CATEGORY_FILTERS[0]
    return products.filter((p) => f.match(p.category))
  }, [products, filter])

  return (
    <section id="products" className="aurora-mesh relative scroll-mt-24">
      <AuroraBlobs variant="violet" />
      {/* Decorative nebula glows - never interactive */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-24 size-96 rounded-full bg-brand/15 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 bottom-10 size-[26rem] rounded-full bg-violet/15 blur-[120px]"
      />
      <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal3D className="max-w-2xl">
          <span className="glass-chip inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_10px_rgba(20,217,194,0.8)]"
            />
            QRSafe Store
          </span>
          <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            <WordReveal text="Everything you carry," />{' '}
            <WordReveal text="protected." delay={0.18} wordClassName="text-aurora" />
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/60">
            Physical QR tags paired with digital privacy controls. Pick a product,
            customise it, and check out in minutes - every order ships with access
            to the full QRSafe platform.
          </p>
        </Reveal3D>

        {/* Trust strip: shipping / returns / checkout reassurance */}
        <Reveal delay={0.06} className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/70">
              <Truck className="size-3.5 text-brand" aria-hidden="true" />
              Free shipping
            </span>
            <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/70">
              <RotateCcw className="size-3.5 text-cyan" aria-hidden="true" />
              Easy returns
            </span>
            <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/70">
              <ShieldCheck className="size-3.5 text-violet" aria-hidden="true" />
              Secure checkout
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mt-3">
          <div className="glass-chip inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-full px-4 py-2.5 text-xs font-medium text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <Package className="size-3.5 text-brand" />
              {products.length} products
            </span>
            <span className="h-1 w-1 rounded-full bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Star className="size-3.5 fill-gold text-gold" />
              <Counter value={4.8} decimals={1} /> loved by families
            </span>
            <span className="h-1 w-1 rounded-full bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-3.5 text-brand" />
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
                'glass-chip inline-flex h-10 items-center rounded-full px-4 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50',
                filter === f.key
                  ? 'border-brand/50 bg-brand/20 text-brand shadow-[0_0_18px_-4px_rgba(20,217,194,0.6)]'
                  : 'text-white/60 hover:border-brand/40 hover:text-white',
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
            <PerspectiveGrid tilt={isMobile ? 0 : 12} from={isMobile ? 1 : 0.94}>
              <Stagger
                key={filter}
                gap={0.035}
                className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-5 xl:grid-cols-4"
              >
                {visible.map((product, i) => {
                  // Amazon/Flipkart behaviour on phones: with an ODD number of
                  // products in a 2-column grid the lone last card otherwise
                  // renders as a weird half-width rectangle. Spanning both
                  // columns fixes the layout while md+ grids are unaffected.
                  const loneLastOnMobile =
                    visible.length % 2 === 1 && i === visible.length - 1
                  return (
                    <StaggerItem
                      key={product.id}
                      y={22}
                      className={cn('h-full', loneLastOnMobile && 'max-md:col-span-2')}
                    >
                      <ProductCard
                        product={product}
                        bestseller={i === 0}
                        commerceEnabled={commerceEnabled}
                        wide={loneLastOnMobile}
                        onSelect={() => setDetail(product)}
                      />
                    </StaggerItem>
                  )
                })}
              </Stagger>
            </PerspectiveGrid>
          )}
        </div>
      </div>

      {detail && (
        <ProductDetailPage
          key={detail.id}
          product={detail}
          products={products}
          onClose={() => setDetail(null)}
          onOpenProduct={(p) => setDetail(p)}
          commerceEnabled={commerceEnabled}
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
          className="glass min-h-[220px] rounded-2xl sm:min-h-[300px]"
        >
          <div className="m-3 aspect-square animate-pulse rounded-xl bg-white/[0.06]" />
          <div className="space-y-2 px-4 pb-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.06]" />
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
  wide = false,
}: {
  product: Product
  bestseller: boolean
  commerceEnabled: boolean
  onSelect: () => void
  /** Lone last card in an odd mobile grid: renders as a compact horizontal
      card (image left, info right) instead of a giant full-width square. */
  wide?: boolean
}) {
  const outOfStock = product.stock <= 0
  const features = Array.isArray(product.features) ? product.features : []

  return (
    <Tilt3D className="h-full rounded-2xl" max={7} glare>
      <article
        className={cn(
          'glass glass-hover group relative flex h-full overflow-hidden rounded-2xl',
          wide ? 'max-md:flex-row' : 'flex-col',
        )}
      >
        <div
          className={cn(
            'p-2 pb-1.5 sm:p-3 sm:pb-0',
            wide && 'max-md:w-[38%] max-md:shrink-0 max-md:p-2 max-md:pb-2',
          )}
        >
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-b from-white/[0.08] to-transparent">
            <ProductImage product={product} />
            {bestseller && (
              <span className="glass-chip neon-teal absolute left-2 top-2 z-10 block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand">
                Bestseller
              </span>
            )}
            {outOfStock && (
              <div className="dk absolute inset-0 z-10 flex items-center justify-center bg-[#0a1424]/70">
                <span className="glass-chip rounded-full px-3 py-1.5 text-xs font-bold text-white">
                  Out of stock
                </span>
              </div>
            )}
          </div>
        </div>

      {/* Amazon/Flipkart-compact content on phones: tighter padding, no
          feature bullets, no stock line, smaller title - the card stays a
          compact commerce tile (~1:1.35) instead of a tall rectangle. */}
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-4">
        <CategoryTag category={product.category} />
        <h3 className="font-display line-clamp-2 text-[12px] font-semibold leading-snug tracking-tight text-white sm:text-sm">
          {product.name}
        </h3>
        <ul className="hidden space-y-1 sm:block">
          {features.slice(0, 2).map((f) => (
            <li key={f} className="flex items-start gap-1.5 text-xs text-white/60">
              <Check className="mt-0.5 size-3 shrink-0 text-brand" />
              <span className="line-clamp-1">{f}</span>
            </li>
          ))}
        </ul>
        <div className="hidden flex-wrap items-center gap-x-3 gap-y-0.5 sm:flex">
          {product.stock > 0 && product.stock < 20 && (
            <span className="text-[11px] font-medium text-gold">
              Only {product.stock} left
            </span>
          )}
          {product.includesQrs > 1 && (
            <span className="text-[11px] text-white/50">
              Includes {product.includesQrs} QR tags
            </span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-white/10 pt-2 sm:pt-3">
          <PriceBlock product={product} />
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            <ArrowRight className="size-4" />
          </span>
        </div>
      </div>

      {!commerceEnabled && (
        <span className="glass-chip pointer-events-none absolute bottom-3 left-4 z-10 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/75">
          Store paused
        </span>
      )}

      <button
        type="button"
        onClick={onSelect}
        className="absolute inset-0 z-20 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
      >
        <span className="sr-only">
          {product.name} - view details{!commerceEnabled ? ' (store paused)' : ''}
        </span>
      </button>
      </article>
    </Tilt3D>
  )
}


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
      <Label htmlFor={id} className="text-xs font-medium text-white/80">
        {field.label}
        {field.required && <span className="text-coral"> *</span>}
      </Label>
      {field.type === 'select' ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger
            id={id}
            className="h-11 w-full rounded-xl"
          >
            <SelectValue
              placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`}
            />
          </SelectTrigger>
          <SelectContent className="mkt-root rounded-xl">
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
          className="min-h-20 rounded-xl"
          placeholder={field.placeholder || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={inputType}
          className="h-11 rounded-xl"
          inputMode={field.type === 'number' ? 'numeric' : field.type === 'tel' ? 'tel' : undefined}
          placeholder={field.placeholder || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error ? (
        <FieldError message={error} />
      ) : (
        field.help && <p className="text-[11px] text-white/50">{field.help}</p>
      )}
    </div>
  )
}
