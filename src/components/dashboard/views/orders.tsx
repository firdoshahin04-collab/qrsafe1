'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Ban,
  Check,
  Copy,
  Info,
  LifeBuoy,
  MapPin,
  Phone,
  ReceiptText,
  Truck,
} from 'lucide-react'
import { apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { EASE_OUT, Reveal3D } from '@/components/shared/reveal'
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
  SectionTitle,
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

/** Compact five-segment progress strip shown on each order card. */
function MiniProgress({ status }: { status: string }) {
  const reduce = useReducedMotion()
  const cancelled = status === 'CANCELLED'
  const idx = cancelled ? -1 : FLOW.indexOf(status as OrderStatus)
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {FLOW.map((s, i) => {
        const done = !cancelled && idx >= i
        const started = cancelled && i === 0
        return (
          <span
            key={s}
            className={cn(
              'relative h-1.5 flex-1 overflow-hidden rounded-full transition-colors duration-500',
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

/**
 * JourneyTracker — cinematic horizontal 3D delivery map (desktop).
 * A neon rail fills toward the current stage while a glowing truck rides it;
 * each stage is a glass orb with its icon, the active one pulsing.
 * Mobile keeps the vertical Stepper above.
 */
function JourneyTracker({ status, events }: { status: string; events: OrderEvent[] }) {
  const reduce = useReducedMotion()
  const eventStatuses = new Set(events.map((e) => e.status))
  const cancelled = status === 'CANCELLED'
  const currentIdx = cancelled ? -1 : FLOW.indexOf(status as OrderStatus)
  const isDone = (i: number) => eventStatuses.has(FLOW[i]) || (!cancelled && currentIdx >= i)
  const isCurrent = (i: number) => !cancelled && i === currentIdx
  const fillPercent = cancelled ? 0 : (Math.max(currentIdx, 0) / (FLOW.length - 1)) * 100
  const delivered = status === 'DELIVERED'

  return (
    <div className="relative hidden pt-1 sm:block">
      {/* Neon rail with animated gradient fill */}
      <div aria-hidden="true" className="fx-journey-rail left-9 right-9">
        <motion.div
          className="fx-journey-fill"
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${fillPercent}%` }}
          transition={{ duration: 1.2, ease: EASE_OUT, delay: 0.25 }}
        />
      </div>

      {/* Glowing delivery truck riding the rail to the current stage */}
      {!reduce && !cancelled ? (
        <div aria-hidden="true" className="absolute left-9 right-9 top-[19px] z-10">
          <motion.div
            className="absolute top-0 -translate-x-1/2"
            initial={{ left: '0%' }}
            animate={{ left: `${fillPercent}%` }}
            transition={{ duration: 1.2, ease: EASE_OUT, delay: 0.25 }}
          >
            <motion.span
              animate={delivered ? undefined : { x: [0, 3, 0] }}
              transition={delivered ? undefined : { duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="flex size-7 items-center justify-center rounded-full border border-brand/50 bg-[#0b1524] text-brand neon-teal"
            >
              <Truck className="size-3.5" aria-hidden />
            </motion.span>
          </motion.div>
        </div>
      ) : null}

      <ol className="relative flex justify-between" aria-label="Delivery journey">
        {FLOW.map((step, i) => {
          const meta = ORDER_STATUS_META[step]
          const Icon = meta?.Icon
          const done = isDone(i)
          const current = isCurrent(i)
          return (
            <li key={step} className="relative z-[1] flex w-[72px] flex-col items-center gap-2 text-center">
              <span className="relative flex size-14 items-center justify-center">
                {current && !reduce ? (
                  <span aria-hidden="true" className="ping-ring absolute inset-0 rounded-2xl border-2 border-brand/50" />
                ) : null}
                <motion.span
                  initial={reduce ? false : { scale: 0.5, opacity: 0, y: 14 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 22, delay: 0.15 + i * 0.09 }}
                  className={cn(
                    'flex size-14 items-center justify-center rounded-2xl border backdrop-blur-md transition-colors duration-500',
                    done
                      ? 'fx-node-glow border-transparent bg-gradient-to-br from-brand to-cyan text-white'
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
              </span>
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
              </div>
            </li>
          )
        })}
      </ol>

      {cancelled ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-600">
          <Ban className="size-4" aria-hidden />
          This order was cancelled. Refunds, if any, are handled by support.
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Track dialog                                                        */
/* ------------------------------------------------------------------ */

function TrackDialog({ order, onClose }: { order: Order | null; onClose: () => void }) {
  // Tracks which order's code was copied, so the flag resets automatically
  // whenever another order is opened (no state-sync effect needed).
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const reduce = useReducedMotion()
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
                <Chip tone={PAYMENT_STATUS_TONE[order.paymentStatus] ?? 'neutral'} className="ml-auto">
                  Payment: {order.paymentStatus}
                </Chip>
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

            {/* 2. Cinematic journey map (desktop) + vertical stepper (mobile) */}
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <SectionTitle>Live journey</SectionTitle>
                <JourneyTracker status={order.status} events={events} />
                <div className="sm:hidden">
                  <Stepper status={order.status} events={events} />
                </div>
              </div>
              <div>
                <SectionTitle>Timeline</SectionTitle>
                {events.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line bg-white px-3.5 py-3 text-sm leading-relaxed text-ink-soft">
                    Updates will appear here as we confirm, pack and ship your order.
                  </p>
                ) : (
                  <ol className="relative space-y-4 border-l border-line pl-5">
                    {events.map((ev, i) => (
                      <motion.li
                        key={ev.id ?? `${ev.status}-${i}`}
                        className="relative"
                        initial={reduce ? false : { opacity: 0, x: 26, filter: 'blur(3px)' }}
                        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                        transition={{ duration: 0.5, delay: 0.15 + i * 0.12, ease: EASE_OUT }}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute -left-[26.5px] top-1.5 size-3 rounded-full border-2',
                            ev.status === 'CANCELLED'
                              ? 'border-danger-soft bg-danger-soft'
                              : 'border-brand bg-white',
                          )}
                        />
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <p
                            className={cn(
                              'text-sm font-semibold',
                              ev.status === 'CANCELLED' ? 'text-danger-soft' : 'text-ink',
                            )}
                          >
                            {ORDER_STATUS_META[ev.status]?.label ?? ev.status}
                          </p>
                          <span className="text-xs text-ink-soft">{fmtEventDate(ev.createdAt)}</span>
                        </div>
                        {ev.note ? (
                          <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{ev.note}</p>
                        ) : null}
                      </motion.li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            {/* 5. Items (with customization details) + shipping address */}
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <SectionTitle>Items</SectionTitle>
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
                <SectionTitle>Shipping address</SectionTitle>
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
  const reduce = useReducedMotion()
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
        <Reveal3D>
          <div className="space-y-4">
            {orders.map((o, i) => (
            <motion.div
              key={o.id}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: Math.min(i * 0.06, 0.3), ease: EASE_OUT }}
            >
              <Card className="card-lift">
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
            </motion.div>
          ))}
          </div>
        </Reveal3D>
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
