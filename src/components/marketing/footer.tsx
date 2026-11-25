'use client'

import { useState } from 'react'
import { Check, LoaderCircle, PackageSearch, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { apiGet } from '@/lib/use-api'
import { BrandMark } from '@/components/shared/brand-mark'
import { scrollToId } from '@/components/shared/scroll-to'
import { useAppStore } from '@/store/app-store'
import { cn } from '@/lib/utils'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'How it works', id: 'how-it-works' },
      { label: 'Products', id: 'products' },
      { label: 'Family safety', id: 'family-safety' },
      { label: 'Privacy controls', id: 'privacy' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', id: 'home' },
      { label: 'Contact', id: 'support' },
      { label: 'Privacy', id: 'privacy' },
      { label: 'Security', id: 'security' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'FAQ & help', id: 'support' },
      { label: 'Lost & found demo', id: 'lost-found' },
    ],
  },
]

interface TrackEvent {
  status: string
  note?: string | null
  createdAt: string
}

interface TrackedOrder {
  ref: string
  status: string
  paymentStatus: string
  carrier?: string | null
  trackingCode?: string | null
  createdAt: string
  updatedAt: string
  items: { name: string; qty: number }[]
  events: TrackEvent[]
}

const REF_RE = /^ORD-[A-Z0-9-]{3,}$/

function statusLabel(s: string): string {
  return s
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function statusTone(s: string): string {
  const v = s.toUpperCase()
  if (v.includes('DELIVER') || v.includes('PAID') || v.includes('COMPLETED')) {
    return 'border-good/30 bg-good/10 text-good'
  }
  if (v.includes('CANCEL') || v.includes('FAIL')) {
    return 'border-danger-soft/30 bg-danger-soft/10 text-danger-soft'
  }
  if (v.includes('SHIP') || v.includes('TRANSIT') || v.includes('PACKED') || v.includes('CONFIRM')) {
    return 'border-brand/30 bg-brand/10 text-brand-strong'
  }
  return 'border-warn/30 bg-warn/10 text-warn'
}

function fmtDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Footer() {
  const year = new Date().getFullYear()
  const navigate = useAppStore((s) => s.navigate)
  const [trackOpen, setTrackOpen] = useState(false)

  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <BrandMark className="h-7 w-7 text-ink" />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">
                QR<span className="text-brand">Safe</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
              Your identity. Your belongings. Your control.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-secondary px-3 py-1 text-xs font-medium text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-good" />
              Made in India
            </span>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} className="lg:col-span-2" aria-label={col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                {col.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      onClick={() => scrollToId(link.id)}
                      className="text-sm text-ink-soft transition-colors hover:text-brand-strong"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="lg:col-span-1" aria-hidden="true" />
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-ink-soft">
            © {year} QRSafe Labs · Made in India ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('security')}
              className="underline-offset-2 hover:text-ink hover:underline"
            >
              Terms
            </button>{' '}
            ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('privacy')}
              className="underline-offset-2 hover:text-ink hover:underline"
            >
              Privacy Policy
            </button>{' '}
            ·{' '}
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="inline-flex items-center gap-1 underline-offset-2 hover:text-brand-strong hover:underline"
            >
              <PackageSearch className="size-3.5" />
              Track order
            </button>
          </p>
          <div className="flex items-center gap-4 text-xs text-ink-soft">
            <a
              href="mailto:help@qrsafe.in"
              className="transition-colors hover:text-brand-strong"
            >
              help@qrsafe.in
            </a>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="text-[11px] text-ink-soft/70 transition-colors hover:text-ink"
            >
              Administrator access
            </button>
          </div>
        </div>
      </div>

      <TrackOrderDialog open={trackOpen} onOpenChange={setTrackOpen} />
    </footer>
  )
}

function TrackOrderDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [ref, setRef] = useState('')
  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState<string | null>(null)

  const openAndReset = (v: boolean) => {
    onOpenChange(v)
    if (v) {
      setOrder(null)
      setError(null)
      setLoading(false)
    }
  }

  const submit = async () => {
    const clean = ref.trim().toUpperCase()
    if (!REF_RE.test(clean)) {
      setError('Enter a valid reference like ORD-4F2K9Q')
      return
    }
    setLoading(true)
    setError(null)
    setOrder(null)
    try {
      const data = await apiGet<{ order: TrackedOrder }>(
        `/api/public/track?ref=${encodeURIComponent(clean)}`,
      )
      setOrder(data.order)
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not fetch the order. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  const events = order
    ? [...order.events].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
    : []

  return (
    <Dialog open={open} onOpenChange={openAndReset}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2 text-lg text-ink">
            <PackageSearch className="size-4.5 text-brand-strong" />
            Track your order
          </DialogTitle>
          <DialogDescription className="text-sm text-ink-soft">
            Enter the order reference from your confirmation email.
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <Input
            aria-label="Order reference"
            placeholder="ORD-4F2K9Q"
            value={ref}
            onChange={(e) => {
              setRef(e.target.value)
              setError(null)
            }}
            className="h-11 flex-1 font-mono uppercase tracking-wide"
            autoComplete="off"
            spellCheck={false}
          />
          <Button
            type="submit"
            className="h-11 shrink-0 rounded-xl bg-brand px-4 text-white hover:bg-brand-strong"
            disabled={loading}
          >
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : 'Track'}
          </Button>
        </form>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-danger-soft/40 bg-danger-soft/10 px-3 py-2.5 text-xs font-medium text-danger-soft"
          >
            {error}
          </p>
        )}

        {!order && !error && !loading && (
          <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center">
            <p className="text-sm font-medium text-ink">No order loaded yet</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              References look like ORD-4F2K9Q and are included in every order
              confirmation we send.
            </p>
          </div>
        )}

        {order && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold tracking-wide text-ink">
                {order.ref}
              </span>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                  statusTone(order.status),
                )}
              >
                {statusLabel(order.status)}
              </span>
              <span className="rounded-full border border-line bg-secondary px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                Payment: {statusLabel(order.paymentStatus)}
              </span>
            </div>

            {(order.carrier || order.trackingCode) && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-secondary/60 px-3 py-2.5 text-xs text-ink">
                {order.carrier && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Truck className="size-3.5 text-brand-strong" />
                    {order.carrier}
                  </span>
                )}
                {order.carrier && order.trackingCode && (
                  <span aria-hidden="true" className="text-line">
                    |
                  </span>
                )}
                {order.trackingCode && (
                  <span className="font-mono font-semibold tracking-wide">
                    {order.trackingCode}
                  </span>
                )}
              </div>
            )}

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                Journey
              </p>
              <div className="relative mt-4 ml-2 space-y-5">
                <span
                  aria-hidden="true"
                  className="absolute left-[7px] top-1 bottom-1 w-px bg-gradient-to-b from-brand/70 via-line to-line"
                />
                {events.map((ev, i) => (
                  <div key={`${ev.status}-${ev.createdAt}-${i}`} className="relative pl-7">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute left-0 top-0.5 flex size-[15px] items-center justify-center rounded-full border-2 bg-white',
                        i === 0 ? 'border-brand' : 'border-line',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-1.5 items-center justify-center rounded-full',
                          i === 0 ? 'bg-brand' : 'bg-ink-soft/40',
                        )}
                      >
                        {i === 0 && <span className="sr-only">Latest update</span>}
                      </span>
                    </span>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      {statusLabel(ev.status)}
                      {i === 0 && <Check className="size-3 text-brand" aria-hidden="true" />}
                    </p>
                    <p className="text-[11px] text-ink-soft">{fmtDate(ev.createdAt)}</p>
                    {ev.note && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                        {ev.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
