'use client'

import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Ban,
  Check,
  Clock,
  Copy,
  Gauge,
  Info,
  LifeBuoy,
  MapPin,
  Package,
  Phone,
  Radio,
  ReceiptText,
  Timer,
  Truck,
} from 'lucide-react'
import { apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { EASE_OUT, Reveal3D, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import { Counter, Float3D, Orbit3D } from '@/components/shared/scroll-3d'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Chip,
  ORDER_STATUS_META,
  ORDER_STATUS_TONE,
  PAYMENT_STATUS_TONE,
  ErrorPanel,
  ListSkeleton,
  PageHeader,
  StatusBadge,
  fmtDateTime,
  safeJsonParse,
  showErr,
} from '../ui'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type OrderStatus = 'PLACED' | 'CONFIRMED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

const FLOW: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED']

interface OrderEvent {
  id: string
  status: string
  note?: string | null
  createdAt: string
}

interface OrderItemDto {
  id: string
  name: string
  qty: number
  price: number
  details?: string | null
}

interface ShippingInfo {
  name: string
  phone: string
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
}

interface Order {
  id: string
  ref: string
  createdAt: string
  updatedAt: string
  status: string
  paymentStatus: string
  paymentMethod: string | null
  subtotal: number
  total: number
  trackingCode?: string | null
  carrier?: string | null
  shipping: string
  items: OrderItemDto[]
  events?: OrderEvent[]
}

interface OrdersPayload {
  orders: Order[]
}

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  UPI_MANUAL: 'UPI (manual)',
  COD: 'Cash on delivery',
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function money(v: number): string {
  return `Rs ${v.toLocaleString('en-IN')}`
}

/** Event timestamps are always rendered in en-IN, per the tracker spec. */
function fmtEventDate(value?: string | Date | null): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** camelCase / snake_case -> 'Child name' style display labels. */
function prettifyKey(key: string): string {
  const spaced = key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .trim()
  if (!spaced) return key
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/** Parses the customization JSON of an order item into label/value rows. */
function parseCustomDetails(raw?: string | null): Array<[string, string]> {
  const parsed = safeJsonParse<Record<string, unknown> | null>(raw ?? null, null)
  if (!parsed || typeof parsed !== 'object') return []
  return Object.entries(parsed)
    .filter(
      ([, v]) =>
        (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') &&
        String(v).trim() !== '',
    )
    .map(
      ([k, v]) =>
        [prettifyKey(k), typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)] as [string, string],
    )
}

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */

/** Section heading whose brand underline draws in (scaleX 0 -> 1) on view. */
function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">
      {children}
      <motion.span
        aria-hidden="true"
        className="mt-1.5 block h-[2px] w-12 origin-left rounded-full bg-gradient-to-r from-brand to-violet"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.7, ease: EASE_OUT }}
      />
    </h2>
  )
}

/** Compact five-segment progress strip with tiny check nodes on each card. */
function MiniProgress({ status }: { status: string }) {
  const reduce = useReducedMotion()
  const cancelled = status === 'CANCELLED'
  const idx = cancelled ? -1 : FLOW.indexOf(status as OrderStatus)
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {FLOW.map((s, i) => {
        const done = !cancelled && idx >= i
        const started = cancelled && i === 0
        return (
          <span key={s} className="flex min-w-0 flex-1 items-center gap-1">
            <span
              className={cn(
                'relative h-1.5 min-w-3 flex-1 overflow-hidden rounded-full transition-colors duration-500',
                done
                  ? 'bg-gradient-to-r from-brand to-cyan shadow-[0_0_10px_rgba(20,217,194,0.5)]'
                  : started
                    ? 'bg-danger-soft/70'
                    : 'bg-line',
              )}
            >
              {!reduce && done && idx === i ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent"
                  style={{
                    transform: 'translateX(-130%)',
                    animation: 'fx-rail-shine 2.4s ease-in-out infinite',
                  }}
                />
              ) : null}
            </span>
            {done ? (
              <Check className="size-2.5 shrink-0 text-brand-strong" aria-hidden />
            ) : (
              <span className={cn('size-1 shrink-0 rounded-full', started ? 'bg-danger-soft/70' : 'bg-line')} />
            )}
          </span>
        )
      })}
    </div>
  )
}

/**
 * Vertical flow stepper: PLACED -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED.
 * A step counts as done when an event with that status exists (falling back to
 * the order's current status so the tracker still works before events stream
 * in). CANCELLED renders a red branch below the normal flow.
 */
function Stepper({ status, events }: { status: string; events: OrderEvent[] }) {
  const reduce = useReducedMotion()
  const eventStatuses = new Set(events.map((e) => e.status))
  const cancelled = status === 'CANCELLED'
  const currentIdx = cancelled ? -1 : FLOW.indexOf(status as OrderStatus)
  const isDone = (i: number) => eventStatuses.has(FLOW[i]) || (!cancelled && currentIdx >= i)
  const isCurrent = (i: number) => !cancelled && i === currentIdx

  return (
    <ol aria-label="Delivery progress">
      {FLOW.map((step, i) => {
        const meta = ORDER_STATUS_META[step]
        const done = isDone(i)
        const current = isCurrent(i)
        const nextDone = i < FLOW.length - 1 ? isDone(i + 1) : false
        return (
          <li key={step} className="relative flex gap-3 pb-5 last:pb-0">
            {i < FLOW.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[19px] top-10 h-[calc(100%-40px)] w-[2px] rounded-full transition-colors duration-500',
                  nextDone
                    ? 'bg-gradient-to-b from-brand to-cyan shadow-[0_0_8px_rgba(20,217,194,0.4)]'
                    : 'bg-line',
                )}
              />
            )}
            <span className="relative flex size-10 shrink-0 items-center justify-center">
              {current && !reduce && (
                <span
                  aria-hidden="true"
                  className="ping-ring absolute inset-0 rounded-full border-2 border-brand/40"
                />
              )}
              <motion.span
                initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24, delay: 0.05 + i * 0.07 }}
                className={cn(
                  'flex size-10 items-center justify-center rounded-full border-2',
                  done
                    ? 'border-transparent bg-gradient-to-br from-brand to-cyan text-white shadow-[0_0_18px_-2px_rgba(20,217,194,0.6)]'
                    : 'border-line bg-white text-ink-soft',
                )}
              >
                {done ? (
                  <Check className="size-4.5" aria-hidden />
                ) : meta ? (
                  <meta.Icon className="size-4.5" aria-hidden />
                ) : (
                  <span className="size-2 rounded-full bg-line" aria-hidden="true" />
                )}
              </motion.span>
            </span>
            <div className="pb-0.5 pt-1.5">
              <p
                className={cn(
                  'text-sm font-semibold leading-tight',
                  done ? 'text-ink' : 'text-ink-soft',
                )}
              >
                {meta?.label ?? step}
              </p>
              {meta?.message ? (
                <p className="mt-0.5 text-xs leading-snug text-ink-soft">{meta.message}</p>
              ) : null}
            </div>
          </li>
        )
      })}

      {cancelled && (
        <li className="relative flex gap-3 pt-2">
          <span className="relative flex size-10 shrink-0 items-center justify-center">
            <motion.span
              initial={reduce ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24, delay: 0.4 }}
              className="flex size-10 items-center justify-center rounded-full border-2 border-danger-soft bg-danger-soft text-white"
            >
              <Ban className="size-4.5" aria-hidden />
            </motion.span>
          </span>
          <div className="pb-0.5 pt-1.5">
            <p className="text-sm font-semibold leading-tight text-danger-soft">Cancelled</p>
            <p className="mt-0.5 text-xs leading-snug text-ink-soft">
              This order will not be processed. Refunds, if any, are handled by support.
            </p>
          </div>
        </li>
      )}
    </ol>
  )
}

/* ------------------------------------------------------------------ */
/* 3D JourneyStage (desktop)                                           */
/* ------------------------------------------------------------------ */

/**
 * JourneyStage — cinematic 3D delivery diorama (desktop).
 * The whole stage sits on a constant 7deg rotateX plane (springing in from
 * 14deg) so the tracker reads as a physical diorama. The neon rail becomes a
 * highway: base asphalt + animated lane dashes + a gradient fill that sweeps
 * to the current stage while a glowing truck (trailing light beam, gentle
 * bounce) rides its edge. DELIVERED morphs the final node into a celebratory
 * green check wrapped in Orbit3D rings; CANCELLED repaints the road red and
 * swaps the truck for a ban badge. Mobile keeps the vertical Stepper.
 */
function JourneyStage({
  status,
  events,
  fallbackTime,
}: {
  status: string
  events: OrderEvent[]
  fallbackTime?: string | null
}) {
  const reduce = useReducedMotion()
  const eventStatuses = new Set(events.map((e) => e.status))
  const cancelled = status === 'CANCELLED'
  const delivered = status === 'DELIVERED'
  const currentIdx = cancelled ? -1 : FLOW.indexOf(status as OrderStatus)
  const isDone = (i: number) => eventStatuses.has(FLOW[i]) || (!cancelled && currentIdx >= i)
  const isCurrent = (i: number) => !cancelled && i === currentIdx
  const fillPercent = cancelled ? 0 : (Math.max(currentIdx, 0) / (FLOW.length - 1)) * 100
  const percent = Math.round(fillPercent)
  const lastEvent = events.length > 0 ? events[events.length - 1] : null
  const lastUpdate = fmtEventDate(lastEvent?.createdAt ?? fallbackTime)
  const eta = delivered ? 'Delivered' : cancelled ? 'Cancelled' : '2-4 days'
  const dashColor = cancelled ? 'rgba(230, 91, 101, 0.75)' : 'rgba(122, 144, 168, 0.85)'

  return (
    <div className="relative hidden pt-1 sm:block">
      <Reveal3D amount={12} lift={36}>
        {/* The diorama plane — constant subtle tilt, springs in from steeper */}
        <motion.div
          data-fxa="manual"
          initial={reduce ? false : { rotateX: 14 }}
          whileInView={{ rotateX: 7 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ type: 'spring', stiffness: 110, damping: 16, delay: 0.1 }}
          style={{ transformPerspective: 1200 }}
          className="fx-ring relative overflow-hidden rounded-3xl border border-line bg-card/70 p-5 shadow-[0_24px_60px_-30px_rgba(13,22,38,0.35)] backdrop-blur-xl sm:p-6"
        >
          {/* Decorative aurora wash inside the stage */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-16 -top-20 h-48 w-48 rounded-full bg-brand/10 blur-3xl" />
            <div className="absolute -bottom-24 -right-12 h-56 w-56 rounded-full bg-violet/10 blur-3xl" />
          </div>

          {/* Stage header */}
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-2.5 items-center justify-center" aria-hidden="true">
                {!reduce && (
                  <span className="ping-ring absolute inline-flex h-full w-full rounded-full bg-brand" />
                )}
                <span className="relative inline-flex size-2.5 rounded-full bg-brand" />
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-soft">
                Live journey
              </p>
            </div>
            {cancelled ? (
              <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                Cancelled
              </span>
            ) : (
              <span className="rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-strong">
                Stage {Math.max(currentIdx, 0) + 1} of {FLOW.length}
              </span>
            )}
          </div>

          {/* The highway + stage nodes */}
          <div className="relative mt-6">
            {/* Road: base rail + moving lane dashes + gradient fill */}
            <div aria-hidden="true">
              <div className="fx-journey-rail left-9 right-9">
                {cancelled ? (
                  <div
                    className="h-full w-full rounded-full"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(230, 91, 101, 0.5), rgba(230, 91, 101, 0.22))',
                      boxShadow: '0 0 12px rgba(230, 91, 101, 0.35)',
                    }}
                  />
                ) : (
                  <motion.div
                    className="fx-journey-fill"
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${fillPercent}%` }}
                    transition={{ duration: 1.2, ease: EASE_OUT, delay: 0.35 }}
                  />
                )}
              </div>

              {/* Animated lane dash markings (static stripe under reduced motion) */}
              {reduce ? (
                <div
                  className="absolute left-9 right-9 top-[27.5px] h-[2px] rounded-full"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, ${dashColor} 0px, ${dashColor} 14px, transparent 14px, transparent 30px)`,
                  }}
                />
              ) : (
                <motion.div
                  className="absolute left-9 right-9 top-[27.5px] h-[2px] rounded-full"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, ${dashColor} 0px, ${dashColor} 14px, transparent 14px, transparent 30px)`,
                  }}
                  animate={{ backgroundPositionX: ['0px', '-30px'] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                />
              )}

              {/* Delivery vehicle riding the fill edge */}
              {!delivered ? (
                <div className="absolute left-9 right-9 top-[19px] z-10">
                  <motion.div
                    className="absolute top-0 -translate-x-1/2"
                    initial={reduce ? false : { left: '0%' }}
                    animate={{ left: `${fillPercent}%` }}
                    transition={{ duration: 1.2, ease: EASE_OUT, delay: 0.35 }}
                  >
                    {cancelled ? (
                      <motion.span
                        initial={reduce ? false : { scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.55 }}
                        className="flex size-7 items-center justify-center rounded-full border border-danger-soft/60 bg-danger-soft text-white shadow-[0_0_16px_-2px_rgba(230,91,101,0.7)]"
                      >
                        <Ban className="size-3.5" aria-hidden />
                      </motion.span>
                    ) : (
                      <>
                        {/* Trailing light beam grows backward from the truck */}
                        <motion.span
                          className="absolute right-[10px] top-1/2 h-[2px] w-16 origin-right -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-brand/40 to-brand"
                          initial={reduce ? false : { scaleX: 0, opacity: 0 }}
                          whileInView={{ scaleX: 1, opacity: 1 }}
                          viewport={{ once: true }}
                          transition={{ type: 'spring', stiffness: 70, damping: 15, delay: 1.2 }}
                        />
                        <motion.span
                          animate={reduce ? undefined : { y: [0, -3, 0] }}
                          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                          className="fx-truck-glow flex size-7 items-center justify-center rounded-full border border-brand/50 bg-[#0b1524] text-brand neon-teal"
                        >
                          <Truck className="size-3.5" aria-hidden />
                        </motion.span>
                      </>
                    )}
                  </motion.div>
                </div>
              ) : null}
            </div>

            <ol className="relative z-[1] flex justify-between" aria-label="Delivery journey">
              {FLOW.map((step, i) => {
                const meta = ORDER_STATUS_META[step]
                const Icon = meta?.Icon
                const done = isDone(i)
                const current = isCurrent(i)
                const arrived = delivered && i === FLOW.length - 1
                return (
                  <li
                    key={step}
                    className="relative z-[1] flex w-[72px] flex-col items-center gap-2 text-center"
                  >
                    <motion.span
                      className="relative flex size-14 items-center justify-center"
                      whileHover={reduce ? undefined : { scale: 1.08, y: -3 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                    >
                      {current && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -left-[14px] -top-[14px]"
                          >
                            <Orbit3D size={84} rings={2} duration={12} />
                          </span>
                          {!reduce && (
                            <span
                              aria-hidden="true"
                              className={cn(
                                'ping-ring absolute inset-0 rounded-2xl border-2',
                                arrived ? 'border-good/50' : 'border-brand/50',
                              )}
                            />
                          )}
                        </>
                      )}
                      <motion.span
                        initial={reduce ? false : { scale: 0.5, opacity: 0, y: 14 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        transition={{ type: 'spring', stiffness: 340, damping: 22, delay: 0.25 + i * 0.09 }}
                        className={cn(
                          'flex size-14 items-center justify-center rounded-2xl border backdrop-blur-md transition-colors duration-500',
                          done
                            ? cn(
                                'fx-node-glow border-transparent bg-gradient-to-br text-white',
                                arrived ? 'from-good to-cyan' : 'from-brand to-cyan',
                              )
                            : current
                              ? 'border-brand/60 bg-brand/10 text-brand'
                              : 'border-line bg-card text-ink-soft/70',
                        )}
                      >
                        {done ? (
                          <Check className="size-5" aria-hidden />
                        ) : Icon ? (
                          <Icon className="size-5" aria-hidden />
                        ) : null}
                      </motion.span>
                    </motion.span>
                    <div>
                      <p
                        className={cn(
                          'text-[11px] font-semibold leading-tight tracking-wide',
                          done || current ? 'text-ink' : 'text-ink-soft/80',
                        )}
                      >
                        {meta?.label ?? step}
                      </p>
                      <p className="mt-0.5 hidden text-[10px] leading-tight text-ink-soft md:block">
                        {meta?.message}
                      </p>
                      {current ? (
                        <motion.span
                          initial={reduce ? false : { opacity: 0, scale: 0.8, y: 4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: 0.75 + i * 0.09, ease: EASE_OUT }}
                          className={cn(
                            'mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em]',
                            arrived
                              ? 'border-good/40 bg-good/10 text-good'
                              : 'border-brand/30 bg-brand/10 text-brand-strong',
                          )}
                        >
                          {arrived ? 'Delivered' : 'Current stage'}
                        </motion.span>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>

          {/* Stage meta strip */}
          <div className="relative mt-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-muted/60 px-3 py-1.5 text-xs font-medium text-ink-soft backdrop-blur">
              <Gauge className="size-3.5 text-brand" aria-hidden />
              <span>
                Order{' '}
                <Counter
                  value={percent}
                  suffix="%"
                  className="font-semibold tabular-nums text-ink"
                />{' '}
                of the way
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-muted/60 px-3 py-1.5 text-xs font-medium text-ink-soft backdrop-blur">
              <Clock className="size-3.5 text-brand" aria-hidden />
              <span>Last update: {lastUpdate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-muted/60 px-3 py-1.5 text-xs font-medium text-ink-soft backdrop-blur">
              <Timer className="size-3.5 text-brand" aria-hidden />
              <span>ETA: {eta}</span>
            </span>
          </div>

          {cancelled ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.45, ease: EASE_OUT }}
              className="mt-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-600 backdrop-blur"
            >
              <Ban className="size-4 shrink-0" aria-hidden />
              This order was cancelled. Refunds, if any, are handled by support.
            </motion.div>
          ) : null}
        </motion.div>
      </Reveal3D>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Flight log (tracking event timeline)                                */
/* ------------------------------------------------------------------ */

const LOG_LINE_VARIANTS = {
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.2 } },
} as const

/**
 * FlightLog — the tracking events rendered as a vertical flight log.
 * Each event is a glass row that staggers in with a gradient status dot,
 * a connecting rail that draws itself in (scaleY), and the formatted
 * timestamp. Empty state is a subtle glass placeholder row.
 */
function FlightLog({ events }: { events: OrderEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-line bg-card/50 px-3.5 py-3 text-sm leading-relaxed text-ink-soft backdrop-blur">
        <Radio className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <span>Tracking events will appear here as your order moves.</span>
      </div>
    )
  }

  return (
    <Stagger step={0.12} className="relative">
      <ol aria-label="Tracking event log" className="space-y-2.5">
        {events.map((ev, i) => {
          const meta = ORDER_STATUS_META[ev.status]
          const danger = ev.status === 'CANCELLED'
          return (
            <li key={ev.id ?? `${ev.status}-${i}`}>
              <StaggerItem className="relative">
                {i < events.length - 1 ? (
                  <motion.span
                    aria-hidden="true"
                    variants={LOG_LINE_VARIANTS}
                    className={cn(
                      'absolute -bottom-2.5 left-[17px] top-4 w-[2px] origin-top rounded-full',
                      danger
                        ? 'bg-danger-soft/50'
                        : 'bg-gradient-to-b from-brand/70 to-cyan/40',
                    )}
                  />
                ) : null}
                <div className="flex items-start gap-3 rounded-xl border border-line bg-card/60 px-3 py-2.5 backdrop-blur">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-1 size-3 shrink-0 rounded-full',
                      danger
                        ? 'bg-danger-soft'
                        : 'bg-gradient-to-br from-brand to-cyan shadow-[0_0_8px_rgba(20,217,194,0.55)]',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <p
                        className={cn(
                          'text-sm font-semibold',
                          danger ? 'text-danger-soft' : 'text-ink',
                        )}
                      >
                        {meta?.label ?? ev.status}
                      </p>
                      <span className="text-xs text-ink-soft">{fmtEventDate(ev.createdAt)}</span>
                    </div>
                    {ev.note ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{ev.note}</p>
                    ) : null}
                  </div>
                </div>
              </StaggerItem>
            </li>
          )
        })}
      </ol>
    </Stagger>
  )
}

/* ------------------------------------------------------------------ */
/* Track dialog                                                        */
/* ------------------------------------------------------------------ */

function TrackDialog({ order, onClose }: { order: Order | null; onClose: () => void }) {
  // Tracks which order's code was copied, so the flag resets automatically
  // whenever another order is opened (no state-sync effect needed).
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copied = !!order && copiedId === order.id

  const events = order?.events ?? []
  const shipping = safeJsonParse<ShippingInfo | null>(order?.shipping ?? null, null)

  const copyTracking = async () => {
    if (!order?.trackingCode) return
    try {
      await navigator.clipboard.writeText(order.trackingCode)
      setCopiedId(order.id)
      toast.success('Tracking code copied')
      window.setTimeout(() => setCopiedId(null), 2000)
    } catch {
      toast.error('Could not copy - please copy the code manually')
    }
  }

  return (
    <Dialog open={!!order} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="thin-scroll max-h-[88vh] overflow-y-auto rounded-2xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">Track order - {order?.ref}</DialogTitle>
          <DialogDescription>
            Placed {order ? fmtDateTime(order.createdAt) : ''} - live status with every step of the
            journey.
          </DialogDescription>
        </DialogHeader>

        {order ? (
          <div className="space-y-6">
            {/* 0. Slim glass summary strip — ref, payment status, total */}
            <div className="flex items-center gap-3 rounded-xl border border-line bg-muted/40 px-3.5 py-2.5 backdrop-blur">
              <span aria-hidden="true" className="shrink-0">
                <Float3D y={3} rotate={2} duration={5}>
                  <span className="flex size-9 items-center justify-center rounded-lg bg-mint text-brand-strong shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
                    <Package className="size-4.5" />
                  </span>
                </Float3D>
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  Order <span className="font-mono">{order.ref}</span>
                </p>
                <p className="text-xs text-ink-soft">
                  {order.paymentMethod
                    ? (PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod)
                    : 'QR card order'}
                </p>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-2.5">
                <Chip tone={PAYMENT_STATUS_TONE[order.paymentStatus] ?? 'neutral'}>
                  Payment: {order.paymentStatus}
                </Chip>
                <p className="text-sm font-semibold tabular-nums text-ink">{money(order.total)}</p>
              </div>
            </div>

            {/* 1. Status header — glass banner with gradient ring + live pulse */}
            <div className="fx-ring relative overflow-hidden rounded-2xl border border-line bg-secondary/60 px-4 py-4">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full bg-brand/15 blur-2xl"
              />
              <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="relative flex size-3 shrink-0 items-center justify-center" aria-hidden="true">
                  <span className="ping-ring absolute inline-flex h-full w-full rounded-full bg-brand" />
                  <span className="relative inline-flex size-3 rounded-full bg-brand" />
                </span>
                <StatusBadge status={order.status} />
                <p className="text-sm font-medium text-ink">
                  {ORDER_STATUS_META[order.status]?.message ?? 'Status updating'}
                </p>
              </div>
            </div>

            {/* 3. Courier line (as soon as a tracking code exists) */}
            {order.trackingCode ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-mint text-brand-strong">
                  <Truck className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  {order.carrier ? (
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                      {order.carrier}
                    </p>
                  ) : null}
                  <code className="mt-0.5 inline-block rounded-md border border-line bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-ink">
                    {order.trackingCode}
                  </code>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto h-8 gap-1.5 text-xs"
                  onClick={() => void copyTracking()}
                >
                  {copied ? (
                    <Check className="size-3.5 text-good" aria-hidden />
                  ) : (
                    <Copy className="size-3.5" aria-hidden />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            ) : null}

            {/* 2. Cinematic 3D journey stage (desktop) + vertical stepper (mobile) */}
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <SectionHeading>Live journey</SectionHeading>
                <JourneyStage
                  status={order.status}
                  events={events}
                  fallbackTime={order.updatedAt}
                />
                <div className="sm:hidden">
                  <Stepper status={order.status} events={events} />
                </div>
              </div>
              <div>
                <SectionHeading>Timeline</SectionHeading>
                <FlightLog events={events} />
              </div>
            </div>

            {/* 5. Items (with customization details) + shipping address */}
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <SectionHeading>Items</SectionHeading>
                <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                  {order.items.map((it) => {
                    const details = parseCustomDetails(it.details)
                    return (
                      <li key={it.id} className="px-3.5 py-3">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-ink">
                            {it.name} <span className="text-ink-soft">x {it.qty}</span>
                          </span>
                          <span className="tabular-nums text-ink-soft">
                            {money(it.price * it.qty)}
                          </span>
                        </div>
                        {details.length > 0 && (
                          <dl className="mt-2 space-y-1 rounded-lg bg-secondary/60 px-2.5 py-2">
                            {details.map(([label, value]) => (
                              <div key={label} className="flex items-baseline justify-between gap-3 text-xs">
                                <dt className="shrink-0 text-ink-soft">{label}</dt>
                                <dd className="text-right font-medium text-ink">{value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
              <div>
                <SectionHeading>Shipping address</SectionHeading>
                {shipping ? (
                  <address className="rounded-xl border border-line bg-white px-3.5 py-3 text-sm not-italic leading-relaxed text-ink">
                    <p className="font-semibold">{shipping.name}</p>
                    <p className="mt-1">{shipping.line1}</p>
                    {shipping.line2 ? <p>{shipping.line2}</p> : null}
                    <p>
                      {shipping.city}, {shipping.state} - {shipping.pincode}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">
                      <Phone className="size-3.5" aria-hidden />
                      {shipping.phone}
                    </p>
                  </address>
                ) : (
                  <p className="rounded-xl border border-dashed border-line bg-white px-3.5 py-3 text-sm text-ink-soft">
                    Address on file - contact support to review delivery details.
                  </p>
                )}
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                  Delivery attempts are made at this address. We never share it on public scan
                  pages.
                </p>
              </div>
            </div>

            {/* 6. Manual UPI note */}
            {order.paymentMethod === 'UPI_MANUAL' && order.paymentStatus === 'PENDING' && (
              <p className="flex items-start gap-2.5 rounded-xl border border-warn/50 bg-warn/10 px-3.5 py-3 text-xs font-medium leading-relaxed text-ink">
                <Info className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
                UPI payment being confirmed by our order desk. You will get a notification the
                moment it is verified - no action needed from you.
              </p>
            )}
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/* View                                                                */
/* ------------------------------------------------------------------ */

export default function OrdersView() {
  const { data, error, loading, refresh } = useApi<OrdersPayload>('/api/orders')
  const [refundTarget, setRefundTarget] = useState<Order | null>(null)
  const [trackTarget, setTrackTarget] = useState<Order | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const requestRefund = async () => {
    if (!refundTarget) return
    if (message.trim().length < 5) {
      toast.error('Tell us briefly why you want a refund (at least 5 characters)')
      return
    }
    setBusy(true)
    try {
      await apiPost('/api/support', {
        subject: `Refund request for ${refundTarget.ref}`,
        message: message.trim(),
        category: 'BILLING',
      })
      toast.success('Refund request filed as a billing ticket - support will reply shortly')
      setRefundTarget(null)
      setMessage('')
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const orders = data?.orders ?? []

  return (
    <div>
      <PageHeader title="Orders" description="QR card packs and replacements you have ordered.">
        <Button variant="outline" className="h-11" onClick={refresh}>
          Refresh
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={3} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="size-5" aria-hidden />}
          title="No orders yet"
          description="When you order physical QR cards from the storefront, they appear here with delivery and payment status."
        />
      ) : (
        <Stagger className="space-y-4" step={0.08}>
          {orders.map((o) => (
            <StaggerItem key={o.id}>
              <Tilt3D max={6} className="h-full">
                {/* data-fxa: card entrance is owned by Stagger, not AutoFx */}
                <Card data-fxa="manual" className="card-lift">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">
                        Order <span className="font-mono">{o.ref}</span>
                      </CardTitle>
                      <Chip tone={ORDER_STATUS_TONE[o.status] ?? 'neutral'}>{o.status}</Chip>
                      <Chip tone={PAYMENT_STATUS_TONE[o.paymentStatus] ?? 'neutral'}>
                        Payment: {o.paymentStatus}
                      </Chip>
                      {o.paymentMethod ? (
                        <Chip tone="neutral">{PAYMENT_METHOD_LABEL[o.paymentMethod] ?? o.paymentMethod}</Chip>
                      ) : null}
                      <span className="ml-auto text-xs text-ink-soft">{fmtDateTime(o.createdAt)}</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <MiniProgress status={o.status} />
                    <ul className="mt-3 divide-y divide-line">
                      {o.items.map((it) => (
                        <li key={it.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="text-ink">
                            {it.name} <span className="text-ink-soft">x {it.qty}</span>
                          </span>
                          <span className="tabular-nums text-ink-soft">{money(it.price * it.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <p className="text-sm font-semibold text-ink">Total: {money(o.total)}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button className="h-11 gap-2 text-xs" onClick={() => setTrackTarget(o)}>
                          <Truck className="size-4" aria-hidden /> Track
                        </Button>
                        <Button
                          variant="outline"
                          className="h-11 gap-2 text-xs"
                          onClick={() => setRefundTarget(o)}
                        >
                          <LifeBuoy className="size-4" aria-hidden /> Request refund
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Tilt3D>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {/* Track dialog */}
      <TrackDialog order={trackTarget} onClose={() => setTrackTarget(null)} />

      {/* Refund dialog */}
      <Dialog open={!!refundTarget} onOpenChange={(v) => !v && setRefundTarget(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Refund request - {refundTarget?.ref}</DialogTitle>
            <DialogDescription>
              This files a billing support ticket with your order attached. No money moves until support reviews it.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what went wrong with this order..."
            rows={4}
            maxLength={2000}
            aria-label="Refund reason"
          />
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setRefundTarget(null)} disabled={busy}>
              Cancel
            </Button>
            <Button className="h-11" onClick={() => void requestRefund()} disabled={busy}>
              {busy ? 'Filing...' : 'File refund request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
