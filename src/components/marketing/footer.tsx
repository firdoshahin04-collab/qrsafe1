'use client'

import { useState } from 'react'
import { ArrowRight, ArrowUp, Check, LoaderCircle, PackageSearch, Sparkles, Truck } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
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
  const [trackOpen, setTrackOpen] = useState(false)
  const reduce = useReducedMotion()
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)

  return (
    <footer className="relative mt-auto border-t border-white/10 bg-black/20">
      {/* Vibrant animated gradient hairline on the top edge */}
      <div
        aria-hidden="true"
        className="scroll-progress absolute inset-x-0 -top-px h-[3px] w-full"
      />

      {/* Soft brand/violet wash rising from the top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-brand/[0.06] via-violet/[0.03] to-transparent"
      />

      {/* Context-aware closing CTA strip */}
      <div className="border-b border-white/10 bg-gradient-to-r from-brand/[0.10] via-white/[0.03] to-cyan/[0.08]">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-7xl flex-col items-start gap-3 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
        >
          <div>
            <p className="font-display text-lg font-semibold tracking-tight text-white">
              {user ? 'Your identities are one tap away.' : 'Ready to make anything findable?'}
            </p>
            <p className="mt-0.5 text-sm text-white/60">
              {user
                ? 'Jump back into your dashboard to manage QRs, items and family safety.'
                : 'Create a free account in under a minute - no card required.'}
            </p>
          </div>
          <Button
            onClick={() => (user ? openDashboard() : openAuth('register'))}
            className="group h-11 shrink-0 rounded-xl bg-gradient-to-r from-brand to-brand-strong px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(18,184,166,0.8)] hover:bg-brand-strong"
          >
            {user ? (
              <>
                Open Dashboard
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                Create free account
              </>
            )}
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Button>
        </motion.div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex w-fit items-center gap-2 transition-transform duration-300 hover:-translate-y-0.5">
              <BrandMark className="h-7 w-7 text-white" />
              <span className="font-display text-lg font-semibold tracking-tight text-white">
                QR<span className="text-brand">Safe</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">
              Your identity. Your belongings. Your control.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs font-medium text-white/60">
              <span className="h-1.5 w-1.5 rounded-full bg-good" />
              Made in India
            </span>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} className="lg:col-span-2" aria-label={col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white">
                {col.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      onClick={() => scrollToId(link.id)}
                      className="text-sm text-white/55 transition-colors hover:text-white"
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

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-white/40">
            © {year} QRSafe Labs · Made in India ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('security')}
              className="underline-offset-2 hover:text-white hover:underline"
            >
              Terms
            </button>{' '}
            ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('privacy')}
              className="underline-offset-2 hover:text-white hover:underline"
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
          <div className="flex items-center gap-4 text-xs text-white/40">
            <a
              href="mailto:help@qrsafe.in"
              className="transition-colors hover:text-brand-strong"
            >
              help@qrsafe.in
            </a>
            <motion.button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              whileHover={reduce ? undefined : { y: -3 }}
              whileTap={reduce ? undefined : { scale: 0.92 }}
              aria-label="Back to top"
              className="night-glass flex size-10 items-center justify-center rounded-full text-white shadow-sm transition-colors hover:border-brand/50 hover:text-brand"
            >
              <ArrowUp className="size-4" />
            </motion.button>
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
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0a0f1a] text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2 text-lg text-white">
            <PackageSearch className="size-4.5 text-brand" />
            Track your order
          </DialogTitle>
          <DialogDescription className="text-sm text-white/60">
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
            className="h-11 flex-1 border-white/15 font-mono uppercase tracking-wide text-white placeholder:text-white/40"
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
          <div className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center">
            <p className="text-sm font-medium text-white">No order loaded yet</p>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              References look like ORD-4F2K9Q and are included in every order
              confirmation we send.
            </p>
          </div>
        )}

        {order && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold tracking-wide text-white">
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
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white/60">
                Payment: {statusLabel(order.paymentStatus)}
              </span>
            </div>

            {(order.carrier || order.trackingCode) && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-white">
                {order.carrier && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Truck className="size-3.5 text-brand-strong" />
                    {order.carrier}
                  </span>
                )}
                {order.carrier && order.trackingCode && (
                  <span aria-hidden="true" className="text-white/30">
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
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white">
                Journey
              </p>
              <div className="relative mt-4 ml-2 space-y-5">
                <span
                  aria-hidden="true"
                  className="absolute left-[7px] top-1 bottom-1 w-px bg-gradient-to-b from-brand/70 via-white/15 to-white/10"
                />
                {events.map((ev, i) => (
                  <div key={`${ev.status}-${ev.createdAt}-${i}`} className="relative pl-7">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute left-0 top-0.5 flex size-[15px] items-center justify-center rounded-full border-2 bg-[#0a0f1a]',
                        i === 0 ? 'border-brand' : 'border-white/15',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-1.5 items-center justify-center rounded-full',
                          i === 0 ? 'bg-brand' : 'bg-white/30',
                        )}
                      >
                        {i === 0 && <span className="sr-only">Latest update</span>}
                      </span>
                    </span>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      {statusLabel(ev.status)}
                      {i === 0 && <Check className="size-3 text-brand" aria-hidden="true" />}
                    </p>
                    <p className="text-[11px] text-white/55">{fmtDate(ev.createdAt)}</p>
                    {ev.note && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-white/55">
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
