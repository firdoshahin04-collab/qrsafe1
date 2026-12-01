'use client'

import { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { EASE_OUT } from '@/components/shared/reveal'
import {
  BadgeCheck,
  Car,
  ClipboardCheck,
  Luggage,
  Package,
  PackageCheck,
  PackageSearch,
  PawPrint,
  Siren,
  Truck,
  UserRound,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'

/* ------------------------------------------------------------------ */
/* Formatters                                                          */
/* ------------------------------------------------------------------ */

export function fmtDate(value?: string | Date | null): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function fmtDateTime(value?: string | Date | null): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function timeAgo(value?: string | Date | null): string {
  if (!value) return 'never'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  const diff = Date.now() - d.getTime()
  if (diff < 60_000) return 'just now'
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return fmtDate(d)
}

export function daysUntil(value?: string | Date | null): number | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function showErr(e: unknown, fallback = 'Something went wrong') {
  toast.error(e instanceof Error ? e.message : fallback)
}

export function greeting(): string {
  const h = new Date().getHours()
  if (h < 5) return 'Working late'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/* ------------------------------------------------------------------ */
/* Layout primitives                                                   */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 18, rotateX: 10, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.55, ease: EASE_OUT }}
      style={{ transformPerspective: 900 }}
      className="relative mb-6 flex flex-wrap items-start justify-between gap-4"
    >
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description ? <p className="mt-1 text-sm text-ink-soft">{description}</p> : null}
        <span
          aria-hidden
          className="relative mt-2 block h-[2px] w-16 overflow-hidden rounded-full bg-gradient-to-r from-brand via-cyan to-violet opacity-80"
        >
          <motion.span
            aria-hidden
            className="absolute inset-0 bg-white/70"
            initial={reduce ? undefined : { x: ['-110%', '110%'] }}
            animate={reduce ? undefined : { x: ['-110%', '110%'] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.4 }}
          />
        </span>
      </div>
      {children ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, x: 22 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT }}
          className="flex flex-wrap items-center gap-2"
        >
          {children}
        </motion.div>
      ) : null}
    </motion.div>
  )
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn('mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft', className)}>
      {children}
    </h2>
  )
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-sm font-medium text-red-700">Could not load this section</p>
        <p className="mt-0.5 text-sm text-red-600/90">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry} className="h-11 shrink-0 border-red-200 bg-white hover:bg-red-50">
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export function ListSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-xl" style={{ opacity: 1 - i * 0.12 }} />
      ))}
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-ink-soft">{hint}</p> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Meta maps                                                           */
/* ------------------------------------------------------------------ */

export const PURPOSE_META: Record<string, { label: string; Icon: typeof UserRound }> = {
  LOST_ITEM: { label: 'Lost item', Icon: PackageSearch },
  LUGGAGE: { label: 'Travel tag', Icon: Luggage },
  PET: { label: 'Pet tag', Icon: PawPrint },
  VEHICLE: { label: 'Vehicle', Icon: Car },
  EMERGENCY: { label: 'Emergency', Icon: Siren },
  PERSONAL: { label: 'Personal', Icon: UserRound },
}

const CHIP_TONES: Record<string, string> = {
  good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warn: 'bg-orange-50 text-orange-700 border-orange-200',
  danger: 'bg-red-50 text-red-600 border-red-200',
  info: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  brand: 'bg-accent text-accent-foreground border-teal-200',
  neutral: 'bg-secondary text-ink border-line',
}

export type ChipTone = keyof typeof CHIP_TONES

export function Chip({ tone = 'neutral', children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return (
    <motion.span
      initial={false}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-sm',
        CHIP_TONES[tone],
        className,
      )}
    >
      {children}
    </motion.span>
  )
}

export const ITEM_STATE_TONE: Record<string, ChipTone> = {
  IN_USE: 'good',
  STORED: 'neutral',
  LOST: 'danger',
  RECOVERED: 'good',
  SOLD: 'info',
  GIFTED: 'info',
  DONATED: 'info',
  RETIRED: 'neutral',
}

export const ITEM_STATE_LABEL: Record<string, string> = {
  IN_USE: 'In use',
  STORED: 'Stored',
  LOST: 'Lost',
  RECOVERED: 'Recovered',
  SOLD: 'Sold',
  GIFTED: 'Gifted',
  DONATED: 'Donated',
  RETIRED: 'Retired',
}

export const CASE_STATUS_TONE: Record<string, ChipTone> = {
  NEW: 'warn',
  PENDING_REVIEW: 'warn',
  OWNER_NOTIFIED: 'info',
  CONVERSATION_STARTED: 'brand',
  RETURN_ARRANGED: 'brand',
  AWAITING_HANDOVER: 'warn',
  RECOVERED: 'good',
  CLOSED: 'neutral',
  DISPUTED: 'danger',
}

export const CASE_STATUS_LABEL: Record<string, string> = {
  NEW: 'New report',
  PENDING_REVIEW: 'Pending review',
  OWNER_NOTIFIED: 'Owner notified',
  CONVERSATION_STARTED: 'Conversation started',
  RETURN_ARRANGED: 'Return arranged',
  AWAITING_HANDOVER: 'Awaiting handover',
  RECOVERED: 'Recovered',
  CLOSED: 'Closed',
  DISPUTED: 'Disputed',
}

export const SCAN_RESULT_TONE: Record<string, ChipTone> = {
  APPROVED: 'good',
  PENDING: 'warn',
  PAUSED: 'warn',
  REVOKED: 'danger',
  NOT_FOUND: 'danger',
}

export const TICKET_STATUS_TONE: Record<string, ChipTone> = {
  OPEN: 'warn',
  IN_PROGRESS: 'info',
  RESOLVED: 'good',
  CLOSED: 'neutral',
}

export const ORDER_STATUS_TONE: Record<string, ChipTone> = {
  PLACED: 'info',
  CONFIRMED: 'warn',
  PACKED: 'brand',
  SHIPPED: 'brand',
  DELIVERED: 'good',
  CANCELLED: 'danger',
}

export const ORDER_STATUS_META: Record<string, { label: string; Icon: LucideIcon; message: string }> = {
  PLACED: { label: 'Placed', Icon: ClipboardCheck, message: 'We have received your order' },
  CONFIRMED: { label: 'Confirmed', Icon: BadgeCheck, message: 'Confirmed - being prepared' },
  PACKED: { label: 'Packed', Icon: Package, message: 'Packed with care' },
  SHIPPED: { label: 'Shipped', Icon: Truck, message: 'On the way' },
  DELIVERED: { label: 'Delivered', Icon: PackageCheck, message: 'Delivered' },
  CANCELLED: { label: 'Cancelled', Icon: XCircle, message: 'Cancelled' },
}

/** Large icon + label badge used in the order delivery tracker dialog. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = ORDER_STATUS_META[status] ?? { label: status, Icon: Package, message: '' }
  const tone = ORDER_STATUS_TONE[status] ?? 'neutral'
  return (
    <motion.span
      initial={false}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold tracking-tight shadow-[0_8px_22px_-10px_rgba(20,217,194,0.45)]',
        CHIP_TONES[tone],
        className,
      )}
    >
      <meta.Icon className="size-4" aria-hidden />
      {meta.label}
    </motion.span>
  )
}

export const PAYMENT_STATUS_TONE: Record<string, ChipTone> = {
  PAID: 'good',
  PENDING: 'warn',
  FAILED: 'danger',
  REFUNDED: 'neutral',
}

/** Shared chat bubble for case threads and support tickets. */
export function ChatBubble({
  side,
  sender,
  content,
  createdAt,
  flagged,
}: {
  side: 'owner' | 'other'
  sender?: string
  content: string
  createdAt: string | Date
  flagged?: boolean
}) {
  return (
    <div className={cn('flex w-full', side === 'owner' ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm sm:max-w-[70%]',
          side === 'owner' ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm border bg-card text-ink',
        )}
      >
        {sender && side === 'other' ? <p className="mb-1 text-xs font-semibold opacity-70">{sender}</p> : null}
        <p className="whitespace-pre-wrap break-words">{content}</p>
        <div className={cn('mt-1 flex items-center gap-2 text-[11px]', side === 'owner' ? 'text-white/70' : 'text-ink-soft')}>
          <span>{fmtDateTime(createdAt)}</span>
          {flagged ? (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">flagged for review</span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/** Field visibility labels used in QR privacy editors (base fields). */
export const VIS_FIELD_LABEL: Record<string, string> = {
  publicName: 'Display name',
  photo: 'Item photo',
  description: 'Short description',
  instructions: 'Public instructions',
  language: 'Preferred language',
  medicalAlert: 'Medical alert',
  category: 'Item category',
}

export const CONTACT_ACTION_LABEL: Record<string, string> = {
  secureMessage: 'Secure messaging',
  foundReport: 'Found reports',
  revealPhone: 'Reveal phone numbers fully',
  showContacts: 'Show emergency contact list',
}
