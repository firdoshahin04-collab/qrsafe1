'use client'

import { useState } from 'react'
import { ArrowRight, Check, LoaderCircle, PackageSearch, Send, Sparkles, Truck } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { apiGet, apiPost } from '@/lib/use-api'
import { BrandMark } from '@/components/shared/brand-mark'
import { scrollToId } from '@/components/shared/scroll-to'
import { Stagger, StaggerItem } from '@/components/shared/scroll-fx'
import { Reveal } from '@/components/shared/reveal'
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
    return 'border-coral/30 bg-coral/10 text-coral'
  }
  if (v.includes('SHIP') || v.includes('TRANSIT') || v.includes('PACKED') || v.includes('CONFIRM')) {
    return 'border-brand/30 bg-brand/10 text-brand'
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
    <footer className="relative mt-auto border-t border-white/[0.06] bg-white/[0.02] pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* pb: keeps the last footer row clear of the fixed mobile signup bar */}
      {/* Neon gradient hairline on the top edge */}
      <div aria-hidden="true" className="fx-divider absolute inset-x-0 top-0" />

      {/* Context-aware closing CTA strip */}
      <div className="border-b border-white/[0.06]">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-7xl flex-col items-start gap-3 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
        >
          <div>
            <p className="font-display text-lg font-semibold tracking-tight text-white/90">
              {user ? 'Your identities are one tap away.' : 'Ready to make anything findable?'}
            </p>
            <p className="mt-0.5 text-sm text-white/60">
              {user
                ? 'Jump back into your dashboard to manage QRs, items and family safety.'
                : 'Create a free account in under a minute - no card required.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => (user ? openDashboard() : openAuth('register'))}
            className="fx-btn-primary group shrink-0"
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
          </button>
        </motion.div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <Stagger className="grid gap-10 lg:grid-cols-12" gap={0.08}>
          <StaggerItem y={18} className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <BrandMark className="h-7 w-7 text-white" />
              <span className="font-display text-lg font-semibold tracking-tight text-white">
                QR<span className="text-brand">Safe</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
              Your identity. Your belongings. Your control.
            </p>
            <span className="glass-chip mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-white/55">
              <span className="h-1.5 w-1.5 rounded-full bg-good" />
              Made in India
            </span>
          </StaggerItem>

          {COLUMNS.map((col) => (
            <StaggerItem key={col.title} y={18} className="lg:col-span-2">
              <nav aria-label={col.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/90">
                  {col.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        onClick={() => scrollToId(link.id)}
                        className="inline-flex items-center text-sm text-white/55 transition-[color,transform] duration-200 hover:text-brand motion-safe:hover:translate-x-1"
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            </StaggerItem>
          ))}

          <div className="lg:col-span-1" aria-hidden="true" />
        </Stagger>

        <Reveal delay={0.08} className="mt-10">
          <div className="glass rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="max-w-sm">
                <p className="font-display text-lg font-semibold tracking-tight text-white/90">
                  Stay in the loop
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/55">
                  Product updates, safety tips and offers. No spam.
                </p>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-white/40">
            © {year} QRSafe Labs · Made in India ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('security')}
              className="transition-colors underline-offset-2 hover:text-white hover:underline"
            >
              Terms
            </button>{' '}
            ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('privacy')}
              className="transition-colors underline-offset-2 hover:text-white hover:underline"
            >
              Privacy Policy
            </button>{' '}
            ·{' '}
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="inline-flex items-center gap-1 underline-offset-2 transition-colors hover:text-brand hover:underline"
            >
              <PackageSearch className="size-3.5" />
              Track order
            </button>
          </p>
          <div className="flex items-center gap-4 text-xs text-white/40">
            <a
              href="mailto:help@qrsafe.in"
              className="transition-colors hover:text-brand"
            >
              help@qrsafe.in
            </a>
          </div>
        </div>
      </div>

      <TrackOrderDialog open={trackOpen} onOpenChange={setTrackOpen} />
    </footer>
  )
}

function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // REAL subscription: files a support ticket of category NEWSLETTER so the
  // team actually receives the address (the old code faked success with a
  // toast and never sent anything).
  const subscribe = async () => {
    const clean = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Enter a valid email address')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await apiPost('/api/support', {
        subject: 'Newsletter subscription',
        email: clean,
        message: `Please add ${clean} to the QRSafe newsletter list.`,
        category: 'NEWSLETTER',
      })
      setEmail('')
      toast.success('Subscribed! Watch your inbox for updates.')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not subscribe. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="w-full max-w-md"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        subscribe()
      }}
    >
      <div className="flex gap-2">
        <Input
          type="email"
          aria-label="Email address"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError(null)
          }}
          className="h-11 flex-1"
          autoComplete="email"
        />
        <button type="submit" disabled={busy} className="fx-btn-primary h-11 shrink-0 px-5 disabled:opacity-60">
          {busy ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          Subscribe
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-coral">
          {error}
        </p>
      )}
    </form>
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
      <DialogContent className="mkt-root max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2 text-lg text-white">
            <PackageSearch className="size-4.5 text-brand" />
            Track your order
          </DialogTitle>
          <DialogDescription className="text-sm text-white/55">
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
          <button
            type="submit"
            className="fx-btn-primary h-11 shrink-0 px-4"
            disabled={loading}
          >
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : 'Track'}
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-2.5 text-xs font-medium text-coral"
          >
            {error}
          </p>
        )}

        {!order && !error && !loading && (
          <div className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center">
            <p className="text-sm font-medium text-white/85">No order loaded yet</p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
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
              <span className="glass-chip rounded-full px-2.5 py-1 text-[11px] font-medium text-white/55">
                Payment: {statusLabel(order.paymentStatus)}
              </span>
            </div>

            {(order.carrier || order.trackingCode) && (
              <div className="glass-chip flex flex-wrap items-center gap-2 rounded-xl px-3 py-2.5 text-xs text-white/85">
                {order.carrier && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Truck className="size-3.5 text-brand" />
                    {order.carrier}
                  </span>
                )}
                {order.carrier && order.trackingCode && (
                  <span aria-hidden="true" className="text-white/25">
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
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/85">
                Journey
              </p>
              <div className="relative mt-4 ml-2 space-y-5">
                <span
                  aria-hidden="true"
                  className="absolute left-[7px] top-1 bottom-1 w-px bg-white/15"
                />
                {events.map((ev, i) => (
                  <div key={`${ev.status}-${ev.createdAt}-${i}`} className="relative pl-7">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute left-0 top-0.5 flex size-[15px] items-center justify-center rounded-full border-2 bg-[#0a1424] dk',
                        i === 0 ? 'border-brand' : 'border-white/20',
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
                    <p className="text-[11px] text-white/50">{fmtDate(ev.createdAt)}</p>
                    {ev.note && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-white/50">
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
