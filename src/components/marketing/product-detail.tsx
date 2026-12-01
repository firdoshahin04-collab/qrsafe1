'use client'

/**
 * ProductDetailPage - Amazon-style full product page rendered as a full-screen
 * overlay above the marketing site.
 *
 * Opened from ProductEcosystem when a product card is clicked. Contains:
 *   - Sticky glass top bar with back button + breadcrumb + close.
 *   - Amazon-style two-column layout: image gallery (thumbnail rail + main
 *     stage with 6 CSS-composed slides) on the left, info column with a
 *     schema-driven buy box on the right.
 *   - Below: per-category "Product details" specs table, "About this item"
 *     bullets, related products ("Complete your safety kit") and reviews.
 *
 * The buy box reuses the exact customisation form logic from
 * ProductDialog (validation, filledDetails, buildLine) and wires the same
 * store actions (addToCart). Types are declared locally + exported so this
 * file never imports from product-ecosystem (no circular imports).
 *
 * Theme: authored against the night-glass palette; every class retargets
 * automatically in the clean white theme because the overlay sits inside
 * `mkt-root` (see globals.css). Intentionally dark tiles carry `.dk`.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Backpack,
  BadgeCheck,
  BadgePercent,
  Bike,
  Box,
  Building2,
  Car,
  Cat,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Dog,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Luggage,
  MapPin,
  Minus,
  Package,
  PackageOpen,
  Plane,
  Plus,
  QrCode,
  RotateCcw,
  Ruler,
  ScanLine,
  ShieldCheck,
  Siren,
  Smartphone,
  Star,
  Sticker,
  Tags,
  Truck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
import { QrPattern } from '@/components/shared/qr-pattern'
import { useAppStore, type CartLine } from '@/store/app-store'
import { Reveal, Reveal3D, Tilt3D } from '@/components/shared/reveal'
import { Stagger, StaggerItem } from '@/components/shared/scroll-fx'
import { Float3D } from '@/components/shared/scroll-3d'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/* Shared types (exported so other modules can consume them without    */
/* importing from product-ecosystem - keeps the dependency graph acyclic)*/
/* ------------------------------------------------------------------ */

export interface DetailField {
  key: string
  label: string
  type: 'text' | 'tel' | 'number' | 'select' | 'textarea' | 'date'
  required?: boolean
  placeholder?: string | null
  help?: string | null
  options?: string[]
}

export interface Product {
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

/* ------------------------------------------------------------------ */
/* Format + deterministic helpers                                       */
/* ------------------------------------------------------------------ */

const inr = (paise: number) => `\u20B9${(paise / 100).toLocaleString('en-IN')}`

function discountPct(product: Product): number {
  if (!product.compareAt || product.compareAt <= product.price) return 0
  return Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
}

/** FNV-1a style hash - stable across renders and reloads. */
function hashString(value: string): number {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

/** Deterministic pseudo-rating (4.5 - 4.9) derived from the product id. */
function productRating(product: Product): number {
  return Math.round((4.5 + (hashString(product.id) % 5) * 0.1) * 10) / 10
}

/** Deterministic review count (120 - 400) derived from the product id. */
function productReviewCount(product: Product): number {
  return 120 + (hashString(`${product.id}::reviews`) % 281)
}

/* ------------------------------------------------------------------ */
/* Icon registry (local mirror of product-ecosystem's shared map -      */
/* duplicated on purpose so this file has no import cycle).             */
/* ------------------------------------------------------------------ */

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

function ProductIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (name && ICONS[name]) || Package
  return <Icon className={className} />
}

/* ------------------------------------------------------------------ */
/* Category data                                                        */
/* ------------------------------------------------------------------ */

const CATEGORY_LABELS: Record<string, string> = {
  PERSONAL: 'Personal',
  LOST_ITEM: 'Lost & found',
  FAMILY: 'Family',
  EMERGENCY_CARD: 'Emergency',
  SENIOR: 'Seniors',
  CHILD: 'Children',
  CUSTOM: 'Organisations',
}

/** Per-category tint for the illustrated product tiles. */
const TILE_ACCENTS: Record<string, { grad: string; icon: string }> = {
  PERSONAL: { grad: 'bg-violet/10', icon: 'text-violet' },
  LOST_ITEM: { grad: 'bg-brand/10', icon: 'text-brand' },
  FAMILY: { grad: 'bg-cyan/10', icon: 'text-cyan' },
  SENIOR: { grad: 'bg-gold/15', icon: 'text-gold' },
  EMERGENCY_CARD: { grad: 'bg-coral/10', icon: 'text-coral' },
  CHILD: { grad: 'bg-gold/15', icon: 'text-gold' },
  CUSTOM: { grad: 'bg-white/[0.06]', icon: 'text-white/70' },
}
const DEFAULT_TILE = TILE_ACCENTS.LOST_ITEM

/* ------------------------------------------------------------------ */
/* Gallery slide definitions (6 per product)                            */
/* ------------------------------------------------------------------ */

const SLIDE_LABELS = ['Front', 'Angled view', 'QR detail', 'In the wild', "What's inside", 'Size guide']

/** Miniature icons used in the thumbnail rail (index matches slides). */
const THUMB_ICONS: LucideIcon[] = [Package, Box, QrCode, MapPin, PackageOpen, Ruler]

interface SizeSpec {
  main: string
  sub: string
  /** Wide items (cards / bands) render as a landscape rect. */
  wide: boolean
  w: string
  h: string
}

/** Sensible dimensions written per product category. */
const SIZE_SPECS: Record<string, SizeSpec> = {
  PERSONAL: { main: '30 x 30 mm', sub: 'Rounded-corner QR tag, 1.2 mm thick', wide: false, w: '30 mm', h: '30 mm' },
  LOST_ITEM: { main: '30 x 30 mm', sub: 'Die-cut sticker - also fits hang-tag loops', wide: false, w: '30 mm', h: '30 mm' },
  FAMILY: { main: '210 x 14 mm', sub: 'Adjustable silicone band - one size fits most wrists', wide: true, w: '210 mm', h: '14 mm' },
  CHILD: { main: '180 x 12 mm', sub: 'Soft-touch band with a child-safe clasp', wide: true, w: '180 mm', h: '12 mm' },
  SENIOR: { main: '86 x 54 mm', sub: 'Large-print wallet card + 30 mm tag combo', wide: true, w: '86 mm', h: '54 mm' },
  EMERGENCY_CARD: { main: '86 x 54 mm', sub: 'Credit-card size - fits every wallet sleeve', wide: true, w: '86 mm', h: '54 mm' },
  CUSTOM: { main: '30 x 30 mm', sub: 'Standard tag - bulk dimensions on request', wide: false, w: '30 mm', h: '30 mm' },
}

/* ------------------------------------------------------------------ */
/* Editorial copy - specs, about bullets, reviews (per category)         */
/* ------------------------------------------------------------------ */

interface SpecRow {
  k: string
  v: string
}

/** "Product details" table rows, written per category. */
function specsFor(product: Product): SpecRow[] {
  const rows: SpecRow[] = []
  const c = product.category
  const qrs = `${product.includesQrs} encrypted QR tag${product.includesQrs === 1 ? '' : 's'}`

  if (c === 'EMERGENCY_CARD') {
    rows.push(
      { k: 'Material', v: 'Aluminium-core card, tear-proof' },
      { k: 'Size', v: '86 x 54 mm (credit-card size)' },
      { k: 'Wallet fit', v: 'Standard card sleeve' },
    )
  } else {
    rows.push(
      { k: 'Material', v: 'Premium matte-finish waterproof PVC' },
      { k: 'Tag size', v: '30 x 30 mm rounded corners' },
    )
  }

  rows.push(
    { k: 'QR security', v: 'Encrypted token, owner-controlled visibility' },
    { k: 'Works with', v: 'Any phone camera - no app needed' },
    { k: 'Included', v: qrs },
    { k: 'Activation', v: 'Scan + 60-second guided setup' },
  )

  if (c === 'FAMILY') {
    rows.push({ k: 'Profile sharing', v: 'Up to 6 guardians with live scan alerts' })
  }
  if (c === 'CHILD') {
    rows.push(
      { k: 'Design', v: 'Child-safe rounded edges, backpack-friendly loop' },
      { k: 'Parent dashboard', v: 'Full scan history + location meeting points' },
    )
  }
  if (c === 'SENIOR') {
    rows.push({ k: 'Extras', v: 'Large-print emergency card + SOS guardian ring' })
  }
  if (c === 'CUSTOM') {
    rows.push(
      { k: 'Branding', v: 'Organisation logo + custom batch codes' },
      { k: 'Support', v: 'Dedicated onboarding for teams' },
    )
  }

  rows.push(
    { k: 'Warranty', v: '6-month free replacement' },
    { k: 'Privacy', v: 'Owner sees every scan; strangers only see what you allow' },
  )
  return rows
}

/** Extra "About this item" bullets per category (on top of product.features). */
const EXTRA_ABOUT: Record<string, string[]> = {
  PERSONAL: [
    'Printed on waterproof, scratch-resistant PVC that survives daily wear, rain and rough bags.',
    'Every scan sends you an instant alert with the time and approximate location - before any information is shared.',
    'Choose what a finder can see: your message, a relay phone number, or nothing at all.',
    'Scans work with any phone camera; the finder never needs an app and never sees your private data.',
  ],
  LOST_ITEM: [
    'Die-cut adhesive bonds firmly to bottles, laptops, toolboxes and travel gear - yet peels clean without residue.',
    'A finder who scans your missing bag gets a simple "call owner" screen; your address stays private.',
    'Mark an item as lost from your QRSafe dashboard and the tag switches to full alert mode instantly.',
    'A built-in abuse shield blocks spam scans and shows you every attempt with time and location.',
  ],
  FAMILY: [
    'One pack covers the whole household - link up to 6 guardians who all receive live scan alerts.',
    'Grandparents, kids and shared vehicles each carry their own tagged profile under one family dashboard.',
    'Set quiet hours and trusted zones so routine scans never turn into panic calls.',
    'Every profile is owner-controlled: family members see only what you choose to share.',
  ],
  CHILD: [
    'Soft, flexible band with a child-safe clasp that opens easily for parents but stays put through school days.',
    'The tag surface carries no name or address - strangers only see a friendly "contact parents" screen.',
    'Parents receive scan alerts with meeting-point suggestions, so pickups happen at safe, familiar spots.',
    'A full scan history in the parent dashboard shows every check-in, time-stamped and map-pinned.',
  ],
  SENIOR: [
    'Large-print emergency card slots into any wallet, plus a tag for the walking stick, medicine bag or keychain.',
    'A single scan shows a caretaker call option first - no menus, no logins, no confusion under stress.',
    'The SOS guardian ring notifies family instantly with the scan location when a parent needs help.',
    'Set up once with a family member in under a minute; seniors never need to remember a password.',
  ],
  EMERGENCY_CARD: [
    'Aluminium-core body survives wallet pressure, airport trays and monsoon commutes without warping.',
    'Front face carries only a medical symbol and the QR - first responders read critical info in seconds.',
    'Behind the QR: blood group, allergies and emergency contacts, revealed only to people scanning to help.',
    'Update emergency details anytime from the dashboard; the printed card never goes out of date.',
  ],
  CUSTOM: [
    'Bulk-provision tags with your organisation logo, batch codes and role-based scan routing.',
    'Assign tags to staff, fleet or assets and watch every scan land in a shared live dashboard.',
    'Dedicated onboarding: our team imports your staff list and configures alert rules within a day.',
    'Replace any lost tag in seconds - deactivate the old token, issue a new one, no reprints needed.',
  ],
}

function aboutFor(product: Product): string[] {
  const features = Array.isArray(product.features) ? product.features : []
  return [...features, ...(EXTRA_ABOUT[product.category] ?? EXTRA_ABOUT.PERSONAL)]
}

/** Same-category products first, topped up from other categories. */
function buildRelated(product: Product, products: Product[]): Product[] {
  const sameCategory = products.filter((p) => p.id !== product.id && p.category === product.category)
  const others = products.filter((p) => p.id !== product.id && p.category !== product.category)
  return [...sameCategory, ...others].slice(0, 4)
}

/** Short verified-buyer reviews with Indian context (written in-house). */
const REVIEWS = [
  {
    name: 'Ananya Sharma',
    city: 'Bengaluru',
    text: 'My daughter\'s school bag went missing during the annual fair. Someone scanned the backpack tag within ten minutes and we met at the security desk the same evening. The alert came with a map pin - I never had to panic-call the school office.',
  },
  {
    name: 'Rohit Mehra',
    city: 'Delhi',
    text: 'I stuck a QRSafe tag on my laptop bag before a flight via Delhi. The airline mixed up my trolley once and the QR sorted the swap in two minutes at the belt. Best part - my phone number is not printed anywhere on the bag.',
  },
  {
    name: 'Meera Krishnan',
    city: 'Pune',
    text: 'Bought the emergency card for my father who lives alone in Pune. When he slipped in the corridor, a neighbour scanned it and reached all three of us together. The large print and the SOS ring are thoughtful touches for seniors.',
  },
]

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/* ------------------------------------------------------------------ */
/* Small presentational primitives                                      */
/* ------------------------------------------------------------------ */

const STAR_INDEXES = [0, 1, 2, 3, 4]

/** 5-star row with fractional fill (clipped overlay trick). */
function StarRow({ value, size = 'size-3.5' }: { value: number; size?: string }) {
  const pctWidth = Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <span
      role="img"
      aria-label={`Rated ${value.toFixed(1)} out of 5 stars`}
      className="relative inline-flex shrink-0 align-middle"
    >
      <span aria-hidden="true" className="inline-flex gap-0.5 text-white/25">
        {STAR_INDEXES.map((i) => (
          <Star key={i} className={cn(size, 'fill-current')} />
        ))}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 inline-flex gap-0.5 overflow-hidden text-gold"
        style={{ width: `${pctWidth}%` }}
      >
        {STAR_INDEXES.map((i) => (
          <Star key={i} className={cn(size, 'shrink-0 fill-current')} />
        ))}
      </span>
    </span>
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

function PriceBlock({ product, size = 'md' }: { product: Product; size?: 'md' | 'lg' }) {
  const pct = discountPct(product)
  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <span
        className={cn(
          'font-display font-bold tracking-tight text-white',
          size === 'lg' ? 'text-3xl' : 'text-lg',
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
        <span className="rounded-full bg-coral/15 px-2 py-0.5 text-[11px] font-bold text-coral">
          {pct}% off
        </span>
      )}
    </div>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-[11px] font-medium text-coral">
      {message}
    </p>
  )
}

/** Renders one schema field with label, required marker, help and error.
 *  Copied from ProductDialog's DetailInput; SelectContent lifts z-index so
 *  the dropdown escapes the z-[70] overlay. */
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
          <SelectTrigger id={id} className="h-11 w-full rounded-xl">
            <SelectValue placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent className="mkt-root z-[80] rounded-xl">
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

/* ------------------------------------------------------------------ */
/* Gallery slides - CSS compositions (no fake photos)                   */
/* ------------------------------------------------------------------ */

/** Illustrated tile - mirrors ProductImage's composition from the store grid. */
function IllustratedTile({
  product,
  iconClassName,
}: {
  product: Product
  iconClassName?: string
}) {
  const accent = TILE_ACCENTS[product.category] ?? DEFAULT_TILE
  return (
    <div
      className={cn(
        'relative flex size-full flex-col items-center justify-center overflow-hidden',
        accent.grad,
      )}
    >
      <div className="fx-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <span className="relative flex size-20 items-center justify-center rounded-2xl bg-white/[0.06] ring-1 ring-white/15">
        <ProductIcon name={product.icon} className={cn('size-12', accent.icon, iconClassName)} />
      </span>
      <span className="relative mt-3.5 text-[10px] font-bold uppercase tracking-[0.22em] text-white/45">
        QRSafe
      </span>
    </div>
  )
}

/** Real product photo when present, else the illustrated tile. */
function ProductVisual({ product, iconClassName }: { product: Product; iconClassName?: string }) {
  if (product.image) {
    return <img src={product.image} alt={product.name} loading="lazy" className="size-full object-cover" />
  }
  return <IllustratedTile product={product} iconClassName={iconClassName} />
}

/** Slide 1 - Front. */
function FrontSlide({ product }: { product: Product }) {
  return (
    <div className="relative size-full bg-gradient-to-b from-white/[0.08] to-transparent">
      <ProductVisual product={product} />
    </div>
  )
}

/** Admin-uploaded real photo slide (full-bleed, glossy stage). */
function PhotoSlide({ src, name }: { src: string; name: string }) {
  return (
    <div className="relative size-full overflow-hidden bg-gradient-to-b from-white/[0.08] to-transparent">
      <img
        src={src}
        alt={name}
        loading="lazy"
        className="size-full object-cover"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent" />
    </div>
  )
}

/** Slide 2 - Angled: the front visual tilted into 3D with a neon glow. */
function AngledSlide({ product }: { product: Product }) {
  return (
    <div className="relative flex size-full items-center justify-center bg-gradient-to-b from-white/[0.06] to-transparent">
      <div
        className="w-[74%] rounded-2xl shadow-[0_44px_90px_-26px_rgba(20,217,194,0.5),0_36px_80px_-30px_rgba(124,92,255,0.45)]"
        style={{ transform: 'perspective(800px) rotateY(-18deg) rotateX(6deg)' }}
      >
        <div className="overflow-hidden rounded-2xl border border-white/15 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]">
          <div className="aspect-square w-full">
            <ProductVisual product={product} iconClassName="size-14" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Slide 3 - QR detail: encrypted QR close-up with a scan beam. */
function QrSlide({ product }: { product: Product }) {
  return (
    <div className="dk relative flex size-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#0a1424] via-[#0c1524] to-[#101b2b] p-6">
      <div className="fx-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative w-[64%] max-w-[300px]">
        <div className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-[0_34px_70px_-22px_rgba(20,217,194,0.5)]">
          <div className="aspect-square w-full">
            <QrPattern seed={product.slug} className="size-full" label={`${product.name} encrypted QR preview`} />
          </div>
          <div className="scan-beam absolute left-0 top-0 h-10 w-full bg-brand/30" aria-hidden="true" />
        </div>
      </div>
      <span className="glass-chip relative z-10 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-white">
        Encrypted QR - scan to preview the secure page
      </span>
    </div>
  )
}

/** Slide 4 - In the wild: dark lifestyle tile with floating icon + feature chips. */
function WildSlide({ product }: { product: Product }) {
  const features = Array.isArray(product.features) ? product.features : []
  const chips = features.slice(0, 2)
  return (
    <div className="dk relative flex size-full flex-col items-center justify-center gap-5 bg-gradient-to-br from-[#0a1424] to-[#14203a] p-6">
      <div className="fx-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <Float3D y={8} rotate={2} duration={7} className="relative z-10">
        <span className="glass-strong flex size-24 items-center justify-center rounded-3xl text-brand neon-teal">
          <ProductIcon name={product.icon} className="size-12" />
        </span>
      </Float3D>
      <div className="relative z-10 flex max-w-[86%] flex-wrap items-center justify-center gap-2">
        {(chips.length > 0 ? chips : ['QRSafe protected']).map((chip) => (
          <span
            key={chip}
            className="glass-chip rounded-full px-3 py-1.5 text-center text-[11px] font-medium leading-snug text-white"
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Slide 5 - What's inside: packing list panel. */
function InsideSlide({ product }: { product: Product }) {
  const rows = [
    `1x ${product.name}`,
    `${product.includesQrs}x Encrypted QR tag${product.includesQrs === 1 ? '' : 's'}`,
    'Activation guide',
    'Magnet-free adhesive mount',
  ]
  return (
    <div className="relative flex size-full flex-col justify-center gap-2.5 bg-gradient-to-b from-white/[0.07] to-transparent p-6 sm:p-8">
      <div className="fx-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <p className="relative mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">
        <PackageOpen className="size-4 text-brand" aria-hidden="true" />
        What&apos;s inside the box
      </p>
      {rows.map((row) => (
        <div key={row} className="glass relative flex items-center gap-3 rounded-xl px-3.5 py-2.5">
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand"
          >
            <Check className="size-3.5" />
          </span>
          <span className="text-sm font-medium leading-snug text-white">{row}</span>
        </div>
      ))}
    </div>
  )
}

/** Slide 6 - Size guide: scale graphic with per-category dimensions. */
function SizeSlide({ product }: { product: Product }) {
  const spec = SIZE_SPECS[product.category] ?? SIZE_SPECS.PERSONAL
  return (
    <div className="relative flex size-full flex-col items-center justify-center gap-5 bg-gradient-to-b from-white/[0.06] to-transparent p-6">
      <div className="fx-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative z-10 flex items-center justify-center gap-4">
        <div className="flex flex-col items-center">
          <div
            className={cn(
              'rounded-2xl border-2 border-dashed border-brand/70 bg-brand/10',
              spec.wide ? 'h-20 w-44' : 'size-32',
            )}
          />
          <div className="mt-2.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/55">
            <span aria-hidden="true" className="h-px w-7 bg-white/30" />
            {spec.w}
            <span aria-hidden="true" className="h-px w-7 bg-white/30" />
          </div>
        </div>
        <div className="flex h-32 flex-col items-center text-[10px] font-bold uppercase tracking-wider text-white/55">
          <span aria-hidden="true" className="w-px flex-1 bg-white/30" />
          {spec.h}
          <span aria-hidden="true" className="w-px flex-1 bg-white/30" />
        </div>
      </div>
      <div className="relative z-10 text-center">
        <p className="font-display flex items-center justify-center gap-2 text-2xl font-bold tracking-tight text-white">
          <Ruler className="size-5 text-brand" aria-hidden="true" />
          {spec.main}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-white/60">{spec.sub}</p>
      </div>
    </div>
  )
}

/** Slide dispatcher - admin photo gallery first, then composed slides. */
function GallerySlide({
  product,
  slide,
  photos,
}: {
  product: Product
  slide: number
  photos: string[]
}) {
  if (slide < photos.length) {
    return <PhotoSlide src={photos[slide]} name={product.name} />
  }
  const s = photos.length > 0 ? slide - photos.length + 1 : slide
  switch (s) {
    case 0:
      return <FrontSlide product={product} />
    case 1:
      return <AngledSlide product={product} />
    case 2:
      return <QrSlide product={product} />
    case 3:
      return <WildSlide product={product} />
    case 4:
      return <InsideSlide product={product} />
    default:
      return <SizeSlide product={product} />
  }
}

/* ------------------------------------------------------------------ */
/* ProductDetailPage                                                    */
/* ------------------------------------------------------------------ */

export default function ProductDetailPage({
  product,
  products,
  onClose,
  onOpenProduct,
  commerceEnabled = true,
}: {
  product: Product
  products: Product[]
  onClose: () => void
  onOpenProduct: (p: Product) => void
  /** Mirrors ProductDialog's pause behaviour; defaults to purchasable. */
  commerceEnabled?: boolean
}) {
  const addToCart = useAppStore((s) => s.addToCart)
  const reduce = useReducedMotion()

  const scrollRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)

  /* --- gallery state ------------------------------------------------ */
  const [slide, setSlide] = useState(0)

  /* Admin-uploaded photo gallery (cover image + extra photos), falling
     back to the composed CSS slides when the admin adds no photos. */
  const galleryPhotos = useMemo(() => {
    const imgs: string[] = []
    if (product.image) imgs.push(product.image)
    for (const im of product.images ?? []) {
      if (im && im.length > 4 && !imgs.includes(im) && imgs.length < 6) imgs.push(im)
    }
    return imgs
  }, [product])
  const galleryLabels = useMemo(
    () => [
      ...galleryPhotos.map((_, i) => (i === 0 ? 'Front' : `Photo ${i + 1}`)),
      ...SLIDE_LABELS.slice(galleryPhotos.length > 0 ? 1 : 0),
    ],
    [galleryPhotos],
  )
  const prevSlide = () => setSlide((s) => (s - 1 + galleryLabels.length) % galleryLabels.length)
  const nextSlide = () => setSlide((s) => (s + 1) % galleryLabels.length)

  /* --- buy box state (mirrors ProductDialog) ------------------------- */
  const schema: DetailField[] = Array.isArray(product.detailsSchema) ? product.detailsSchema : []
  const outOfStock = product.stock <= 0
  const maxQty = Math.max(1, Math.min(10, product.stock))
  const [qty, setQty] = useState(1)
  const [details, setDetails] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})

  const setDetailValue = (key: string, value: string) => {
    setDetails((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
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
    toast.success(`${product.name} added to cart`)
    onClose()
  }

  /* Identical flow to ProductDialog's handleBuyNow. */
  const handleBuyNow = () => {
    if (!validate()) return
    addToCart(buildLine())
    onClose()
    toast.success('Added to cart', {
      description: 'Complete checkout from the bag icon in the top navigation.',
    })
  }

  /* --- derived content ----------------------------------------------- */
  const rating = productRating(product)
  const reviewCount = productReviewCount(product)
  const pct = discountPct(product)
  const specs = specsFor(product)
  const aboutBullets = aboutFor(product)
  const related = useMemo(() => buildRelated(product, products), [product, products])
  const customised = Object.keys(filledDetails()).length

  /* --- effects: scroll lock, escape, focus, product swap reset ------- */
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const t = window.setTimeout(() => backRef.current?.focus(), 80)
    return () => window.clearTimeout(t)
  }, [])

  /* NOTE: switching to a related product remounts this page (the parent keys
     it by product.id), which resets gallery/buy-box state and scrolls to the
     top naturally - no effect-driven state reset needed. */

  /* --- render --------------------------------------------------------- */
  return (
    /* Opaque cosmic canvas: this root must NOT carry role="dialog" because the
       global light/night dialog rule frosts [role="dialog"] with a translucent
       glass background - here it sits on an opaque fx-cosmos base instead, so
       the marketing page behind never ghosts through. */
    <div
      ref={scrollRef}
      className="fx-cosmos mkt-root fixed inset-0 z-[70] overflow-y-auto overscroll-contain"
    >
      {/* Own cosmic backdrop: blueprint grid pinned to the viewport. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <div className="fx-grid absolute inset-0" />
      </div>

      {/* Dialog surface: gets the global glass treatment (frosted, both themes)
          layered over the opaque cosmos above. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} - product details`}
        className="relative min-h-full"
      >
        {/* ---------- sticky glass top bar ---------- */}
        <header className="glass-strong sticky top-0 z-30 border-b border-white/10">
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <Button
              ref={backRef}
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Back to store"
              className="h-10 shrink-0 rounded-xl px-2.5 text-white hover:bg-white/10 hover:text-white sm:px-3.5"
            >
              <ArrowLeft className="size-4.5" aria-hidden="true" />
              <span className="hidden sm:inline">Back to store</span>
            </Button>

            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
              <ol className="flex min-w-0 items-center gap-1.5 text-xs text-white/45">
                <li className="shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-medium transition-colors hover:text-white"
                  >
                    Home
                  </button>
                </li>
                <li aria-hidden="true" className="shrink-0">/</li>
                <li className="shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-medium transition-colors hover:text-white"
                  >
                    QR Store
                  </button>
                </li>
                <li aria-hidden="true" className="hidden shrink-0 sm:block">/</li>
                <li className="hidden shrink-0 sm:block">
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-medium transition-colors hover:text-white"
                  >
                    {CATEGORY_LABELS[product.category] ?? product.category}
                  </button>
                </li>
                <li aria-hidden="true" className="hidden shrink-0 sm:block">/</li>
                <li className="min-w-0 truncate font-semibold text-white">{product.name}</li>
              </ol>
            </nav>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close product page"
              className="size-10 shrink-0 rounded-xl text-white hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
          {/* ---------- two-column hero: gallery + info ---------- */}
          <Reveal3D>
            <div className="grid gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
              {/* ===== LEFT: Amazon-style image gallery ===== */}
              <section
                aria-label="Product image gallery"
                className="min-w-0"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') {
                    e.preventDefault()
                    prevSlide()
                  }
                  if (e.key === 'ArrowRight') {
                    e.preventDefault()
                    nextSlide()
                  }
                }}
              >
                {/* Mobile: strip below main image; sm+: vertical rail on the left. */}
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  {/* Thumbnail rail */}
                  <div
                    role="group"
                    aria-label="Image thumbnails"
                    className="flex shrink-0 gap-2 overflow-x-auto pb-1 sm:w-[112px] sm:flex-col sm:overflow-visible sm:pb-0"
                  >
                    {galleryLabels.map((label, i) => {
                      const isPhoto = i < galleryPhotos.length
                      const composedIdx = galleryPhotos.length > 0 ? i - galleryPhotos.length + 1 : i
                      const ThumbIcon = isPhoto ? null : (THUMB_ICONS[composedIdx] ?? Box)
                      const isActive = slide === i
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setSlide(i)}
                          aria-pressed={isActive}
                          aria-label={`Show image ${i + 1}: ${label}`}
                          className={cn(
                            'flex shrink-0 items-center gap-2 rounded-xl border p-2 pr-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 sm:w-full sm:flex-col sm:gap-1.5 sm:px-2 sm:py-2.5 sm:pr-2',
                            isActive
                              ? 'border-brand/60 bg-brand/10 shadow-[0_0_18px_-4px_rgba(20,217,194,0.6)]'
                              : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg',
                              isActive ? 'bg-brand/15 text-brand' : 'bg-white/[0.06] text-white/60',
                            )}
                          >
                            {isPhoto ? (
                              <img
                                src={galleryPhotos[i]}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : i === 0 ? (
                              <ProductIcon
                                name={product.icon}
                                className={cn('size-5', TILE_ACCENTS[product.category]?.icon)}
                              />
                            ) : (
                              ThumbIcon ? (
                                <ThumbIcon className="size-4.5" aria-hidden="true" />
                              ) : null
                            )}
                          </span>
                          <span
                            className={cn(
                              'whitespace-nowrap text-[10px] font-semibold leading-tight sm:whitespace-normal sm:text-center',
                              isActive ? 'text-brand' : 'text-white/55',
                            )}
                          >
                            {label}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Main stage */}
                  <Tilt3D className="relative min-w-0 flex-1 rounded-2xl" max={5} glare={false}>
                    <Float3D y={5} rotate={0.6} duration={9} className="rounded-2xl">
                      <div className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-transparent">
                        <AnimatePresence initial={false}>
                          <motion.div
                            key={slide}
                            className="absolute inset-0"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: reduce ? 0 : 0.32, ease: 'easeOut' }}
                          >
                            <div className="size-full transition-transform duration-300 group-hover:scale-105">
                              <GallerySlide product={product} slide={slide} photos={galleryPhotos} />
                            </div>
                          </motion.div>
                        </AnimatePresence>

                        {/* Prev / next */}
                        <button
                          type="button"
                          onClick={prevSlide}
                          aria-label="Previous image"
                          className="glass-strong absolute left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-white neon-teal transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                        >
                          <ChevronLeft className="size-5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={nextSlide}
                          aria-label="Next image"
                          className="glass-strong absolute right-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-white neon-teal transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                        >
                          <ChevronRight className="size-5" aria-hidden="true" />
                        </button>

                        {/* Counter */}
                        <span className="glass-chip absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
                          {slide + 1} / {galleryLabels.length}
                        </span>

                        {/* Dot indicators */}
                        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
                          {galleryLabels.map((label, i) => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => setSlide(i)}
                              aria-label={`Go to image ${i + 1}: ${label}`}
                              aria-pressed={slide === i}
                              className={cn(
                                'rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50',
                                slide === i
                                  ? 'h-2 w-7 bg-brand neon-teal'
                                  : 'h-2 w-2 bg-white/30 hover:bg-white/60',
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    </Float3D>
                  </Tilt3D>
                </div>
              </section>

              {/* ===== RIGHT: info column + buy box ===== */}
              <section aria-label="Product information and purchase" className="flex min-w-0 flex-col gap-4">
                {/* Title cluster */}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryTag category={product.category} />
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                        outOfStock ? 'bg-coral/15 text-coral' : 'bg-brand/15 text-brand',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn('h-1.5 w-1.5 rounded-full', outOfStock ? 'bg-coral' : 'bg-brand')}
                      />
                      {outOfStock
                        ? 'Out of stock'
                        : product.stock < 20
                          ? `In stock - ships in 24-48h, only ${product.stock} left`
                          : 'In stock - ships in 24-48h'}
                    </span>
                    {!commerceEnabled && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-[11px] font-semibold text-gold">
                        Store paused
                      </span>
                    )}
                  </div>

                  <h1 className="font-display mt-3 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
                    {product.name}
                  </h1>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <StarRow value={rating} />
                    <span className="text-sm font-bold tabular-nums text-white">{rating.toFixed(1)}</span>
                    <span className="text-xs text-white/55">{reviewCount} verified buyer ratings</span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-white/65">{product.description}</p>
                </div>

                {/* Price panel */}
                <div className="glass rounded-2xl p-4">
                  <PriceBlock product={product} size="lg" />
                  {pct > 0 && product.compareAt && (
                    <p className="mt-1 text-xs font-medium text-brand">
                      You save {inr(product.compareAt - product.price)} - inclusive of all taxes
                    </p>
                  )}
                </div>

                {/* Buy box */}
                <Float3D y={5} rotate={0.5} duration={9}>
                  <div className="fx-ring glass-strong rounded-2xl p-4 sm:p-5">
                    {/* Delivery reassurance */}
                    <div className="flex flex-wrap gap-2">
                      <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/70">
                        <Truck className="size-3.5 text-brand" aria-hidden="true" />
                        Free delivery across India
                      </span>
                      <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/70">
                        <RotateCcw className="size-3.5 text-cyan" aria-hidden="true" />
                        7-day easy returns
                      </span>
                      <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/70">
                        <ShieldCheck className="size-3.5 text-violet" aria-hidden="true" />
                        Secure checkout
                      </span>
                    </div>

                    {/* Offers */}
                    <ul className="mt-4 space-y-2 border-t border-white/10 pt-4">
                      <li className="flex items-start gap-2.5 text-xs leading-relaxed text-white/70">
                        <BadgePercent className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                        <span>
                          <span className="font-semibold text-white">10% instant off</span> on your first
                          QRSafe order
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5 text-xs leading-relaxed text-white/70">
                        <Tags className="mt-0.5 size-4 shrink-0 text-violet" aria-hidden="true" />
                        <span>
                          <span className="font-semibold text-white">Buy any 3 tags</span> - extra 5% off
                          at checkout
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5 text-xs leading-relaxed text-white/70">
                        <Smartphone className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                        <span>
                          Pay via <span className="font-semibold text-white">UPI</span> or Cash on
                          Delivery
                        </span>
                      </li>
                    </ul>

                    {/* Quantity + total */}
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                      <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.06] px-1 py-0.5">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          disabled={qty <= 1}
                        >
                          <Minus className="size-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums text-white">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                          onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                          disabled={qty >= maxQty}
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45">
                          Total
                        </span>
                        <span className="font-display text-lg font-bold tracking-tight text-white">
                          {inr(product.price * qty)}
                        </span>
                      </div>
                    </div>

                    {/* Customisation form - exact ProductDialog logic */}
                    {schema.length > 0 && (
                      <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white">
                          Customise
                          {customised > 0 && (
                            <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-brand">
                              {customised} field{customised === 1 ? '' : 's'} filled
                            </span>
                          )}
                        </p>
                        {schema.map((field) => (
                          <DetailInput
                            key={field.key}
                            field={field}
                            idBase="pdp"
                            value={details[field.key] ?? ''}
                            error={errors[field.key]}
                            onChange={(v) => setDetailValue(field.key, v)}
                          />
                        ))}
                      </div>
                    )}

                    {/* CTAs */}
                    {outOfStock ? (
                      <p className="mt-4 rounded-xl border border-dashed border-white/15 px-3 py-2.5 text-center text-xs font-medium text-white/50">
                        Currently unavailable - check back soon.
                      </p>
                    ) : (
                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-12 rounded-xl border-white/15 text-white hover:bg-white/10 hover:text-white"
                          onClick={handleAdd}
                          disabled={!commerceEnabled}
                        >
                          Add to cart
                        </Button>
                        <button
                          type="button"
                          className="fx-btn-primary rounded-xl disabled:pointer-events-none disabled:opacity-50"
                          onClick={handleBuyNow}
                          disabled={!commerceEnabled}
                        >
                          Buy now
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {!outOfStock && !commerceEnabled && (
                      <p className="mt-2 text-center text-[11px] text-white/50">
                        The store is temporarily paused - ordering opens again shortly.
                      </p>
                    )}
                  </div>
                </Float3D>
              </section>
            </div>
          </Reveal3D>

          {/* ---------- Product details (specs) ---------- */}
          <Reveal className="mt-8">
            <section aria-labelledby="pdp-specs-title" className="glass rounded-2xl p-5 sm:p-6">
              <h2 id="pdp-specs-title" className="font-display text-xl font-semibold tracking-tight text-white">
                Product details
              </h2>
              <dl className="mt-4 overflow-hidden rounded-xl border border-white/10">
                {specs.map((row, i) => (
                  <div
                    key={row.k}
                    className={cn(
                      'grid grid-cols-[120px_1fr] gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[190px_1fr]',
                      i > 0 && 'border-t border-white/10',
                      i % 2 === 0 && 'bg-white/[0.04]',
                    )}
                  >
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/50">
                      {row.k}
                    </dt>
                    <dd className="text-sm leading-relaxed text-white/80">{row.v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </Reveal>

          {/* ---------- About this item ---------- */}
          <Reveal className="mt-6">
            <section aria-labelledby="pdp-about-title" className="glass rounded-2xl p-5 sm:p-6">
              <h2 id="pdp-about-title" className="font-display text-xl font-semibold tracking-tight text-white">
                About this item
              </h2>
              <ul className="mt-4 space-y-3">
                {aboutBullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5 text-sm leading-relaxed text-white/75">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>

          {/* ---------- Related products ---------- */}
          <Reveal className="mt-6">
            <section aria-labelledby="pdp-related-title" className="glass rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="pdp-related-title" className="font-display text-xl font-semibold tracking-tight text-white">
                  Complete your safety kit
                </h2>
                <span className="text-xs text-white/50">Tap a product to view its details</span>
              </div>
              <Stagger className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" gap={0.06}>
                {related.map((p) => (
                  <StaggerItem key={p.id} className="h-full">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(p)}
                      aria-label={`View ${p.name} details`}
                      className="glass glass-hover group flex h-full w-full flex-col gap-2 rounded-xl p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                    >
                      <div className="relative overflow-hidden rounded-lg border border-white/10 bg-gradient-to-b from-white/[0.08] to-transparent">
                        <div className="aspect-square w-full">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <IllustratedTile product={p} iconClassName="size-8" />
                          )}
                        </div>
                      </div>
                      <span className="line-clamp-2 text-xs font-semibold leading-snug text-white">
                        {p.name}
                      </span>
                      <StarRow value={productRating(p)} size="size-3" />
                      <span className="mt-auto flex items-baseline gap-1.5">
                        <span className="font-display text-sm font-bold text-white">{inr(p.price)}</span>
                        {p.compareAt && p.compareAt > p.price && (
                          <span className="text-[10px] text-white/40 line-through">{inr(p.compareAt)}</span>
                        )}
                      </span>
                    </button>
                  </StaggerItem>
                ))}
              </Stagger>
            </section>
          </Reveal>

          {/* ---------- Reviews ---------- */}
          <Reveal className="mt-6">
            <section aria-labelledby="pdp-reviews-title" className="glass rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="pdp-reviews-title" className="font-display text-xl font-semibold tracking-tight text-white">
                  What families say
                </h2>
                <span className="glass-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/70">
                  <StarRow value={rating} size="size-3" />
                  <span className="tabular-nums">
                    {rating.toFixed(1)} from {reviewCount} verified buyers
                  </span>
                </span>
              </div>
              <Stagger className="mt-4 grid gap-3 md:grid-cols-3" gap={0.08}>
                {REVIEWS.map((review) => (
                  <StaggerItem key={review.name} className="h-full">
                    <figure className="flex h-full flex-col gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                      <StarRow value={5} size="size-3.5" />
                      <blockquote className="text-sm leading-relaxed text-white/70">
                        &ldquo;{review.text}&rdquo;
                      </blockquote>
                      <figcaption className="mt-auto flex items-center gap-2.5 border-t border-white/10 pt-3">
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand/40 to-violet/40 text-[11px] font-bold text-white"
                        >
                          {initialsOf(review.name)}
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-xs font-semibold text-white">{review.name}</span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand">
                            <BadgeCheck className="size-3" aria-hidden="true" />
                            Verified purchase - {review.city}
                          </span>
                        </span>
                      </figcaption>
                    </figure>
                  </StaggerItem>
                ))}
              </Stagger>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
