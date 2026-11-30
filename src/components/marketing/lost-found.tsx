'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  BellRing,
  CheckCircle2,
  CircleCheck,
  LoaderCircle,
  MapPin,
  MessageCircle,
  ScanLine,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { apiGet } from '@/lib/use-api'
import { useAppStore } from '@/store/app-store'
import { CountUp } from '@/components/shared/counter'
import { Parallax } from '@/components/shared/reveal'
import {
  ClipReveal,
  ScrollScale,
  SlideIn,
  Stagger,
  StaggerItem,
} from '@/components/shared/scroll-fx'
import { Float3D, ScrollRotate, ScrollZoom } from '@/components/shared/scroll-3d'
import { SectionHeading } from '@/components/shared/section-heading'
import { QrPattern } from '@/components/shared/qr-pattern'
import { cn } from '@/lib/utils'

interface DemoQr {
  available?: boolean
  token?: string
}

const STAGES = [
  { key: 'scan', label: 'QR scan' },
  { key: 'report', label: 'Found report' },
  { key: 'message', label: 'Anonymous message' },
  { key: 'notify', label: 'Owner notification' },
  { key: 'recovered', label: 'Recovery confirmed' },
] as const

type StageKey = (typeof STAGES)[number]['key']

export default function LostFound() {
  return (
    <section
      id="lost-found"
      className="aurora-mesh relative isolate scroll-mt-24 overflow-hidden bg-secondary/60"
    >
      {/* Soft brand blob drifting behind the copy - purely decorative */}
      <Parallax
        speed={34}
        className="pointer-events-none absolute -left-20 top-28 -z-10 hidden lg:block"
      >
        <div aria-hidden="true" className="h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
      </Parallax>
      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
        <SlideIn from="left">
          <SectionHeading
            align="left"
            eyebrow="Lost & found"
            title="Lost becomes"
            highlight="found."
            subtitle="When someone scans your QR, they reach you through secure, anonymous messaging. No phone numbers are exchanged and no personal data is exposed - just a simple conversation that gets your things home."
          />
          <Stagger className="mt-6 space-y-3">
            {[
              {
                icon: ShieldCheck,
                text: 'The finder sees only what you chose to share',
              },
              {
                icon: MessageCircle,
                text: 'Messages flow through QRSafe - your number stays private',
              },
              {
                icon: CircleCheck,
                text: 'Recovery cases are tracked until the item is back in your hands',
              },
            ].map((item) => (
              <StaggerItem
                key={item.text}
                className="flex items-start gap-3 rounded-xl border border-line bg-white p-3 text-sm text-ink shadow-xs transition-colors duration-300 hover:border-brand/40 hover:shadow-md"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-mint text-brand-strong">
                  <item.icon className="size-4" />
                </span>
                {item.text}
              </StaggerItem>
            ))}
          </Stagger>
          <TryDemoButton />
        </SlideIn>

        <SlideIn from="right" delay={0.12} className="flex justify-center">
          <ScrollScale from={0.9} className="relative">
            <ScrollZoom from={0.88} blur={6}>
              {/* ClipReveal box gets a little padding so the phone's drop shadow is not clipped away */}
              <ClipReveal className="px-2 pb-6">
                <StageCycle />
              </ClipReveal>
            </ScrollZoom>
            <ScrollRotate
              from={8}
              className="pointer-events-none absolute -bottom-4 left-2 z-20 hidden sm:block"
            >
              <span
                aria-hidden="true"
                className="flex size-14 items-center justify-center rounded-full border border-line bg-white/85 text-brand shadow-lg backdrop-blur"
              >
                <ShieldCheck className="size-6" />
              </span>
            </ScrollRotate>
            <Float3D
              y={8}
              rotate={1.5}
              duration={6.5}
              className="pointer-events-none absolute -top-7 right-3 z-20 hidden sm:block"
            >
              <span className="flex items-center gap-2 rounded-full border border-line bg-white/85 px-3.5 py-2 text-xs font-semibold text-ink shadow-lg backdrop-blur">
                <BellRing className="size-4 text-brand" />
                Scan alerts instantly
              </span>
            </Float3D>
          </ScrollScale>
        </SlideIn>
      </div>
    </section>
  )
}

function TryDemoButton() {
  const openScan = useAppStore((s) => s.openScan)
  const openAuth = useAppStore((s) => s.openAuth)
  const [trying, setTrying] = useState(false)

  const tryDemo = async () => {
    setTrying(true)
    try {
      const data = await apiGet<DemoQr>('/api/public/demo-qr')
      if (data?.token) {
        openScan(data.token, 'home')
      } else {
        toast.error('The live demo is not available right now.')
      }
    } catch {
      toast.error('Could not start the demo - please try again in a moment.')
    } finally {
      setTrying(false)
    }
  }

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Button
        onClick={tryDemo}
        disabled={trying}
        className="h-11 min-w-[44px] rounded-lg bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-ink/90"
      >
        {trying ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            Opening demo...
          </>
        ) : (
          <>
            <ScanLine className="size-4" />
            Try the live demo
          </>
        )}
      </Button>
      <button
        type="button"
        onClick={() => openAuth('register')}
        className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline"
      >
        Create an identity first
      </button>
    </div>
  )
}

/** Auto-cycling phone mock that walks through the five recovery stages. */
function StageCycle() {
  const reduce = useReducedMotion()
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => {
      setStage((s) => (s + 1) % STAGES.length)
    }, 2400)
    return () => window.clearInterval(id)
  }, [reduce])

  if (reduce) {
    return (
      <Stagger className="w-full max-w-sm space-y-3">
        {STAGES.map((s, i) => (
          <StaggerItem
            key={s.key}
            className="card-lift flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint font-display text-xs font-bold text-brand-strong">
              {i + 1}
            </span>
            <p className="text-sm font-medium text-ink">{s.label}</p>
          </StaggerItem>
        ))}
      </Stagger>
    )
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="w-[270px] rounded-[2.5rem] border border-line bg-gradient-to-b from-white to-secondary p-2 shadow-[0_40px_80px_-34px_rgba(16,27,43,0.35)]">
        <div className="relative h-[440px] overflow-hidden rounded-[2.15rem] bg-background">
          <div className="flex items-center justify-between border-b border-line bg-white px-4 py-2.5">
            <span className="text-xs font-bold tracking-tight text-ink">
              QR<span className="text-brand">Safe</span>
            </span>
            <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold text-brand-strong">
              Live demo
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 top-[45px] px-3 py-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={STAGES[stage].key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                <StageScreen stage={STAGES[stage].key} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2" role="tablist" aria-label="Demo stages">
        {STAGES.map((s, i) => (
          <motion.button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={i === stage}
            aria-label={s.label}
            onClick={() => setStage(i)}
            whileHover={reduce ? undefined : { scale: 1.35 }}
            whileTap={reduce ? undefined : { scale: 0.9 }}
            className={cn(
              'h-2.5 rounded-full transition-all duration-300',
              i === stage ? 'w-7 bg-brand' : 'w-2.5 bg-line hover:bg-brand/40',
            )}
          />
        ))}
      </div>
    </div>
  )
}

function StageScreen({ stage }: { stage: StageKey }) {
  if (stage === 'scan') {
    return (
      <div className="flex h-full flex-col rounded-2xl border border-line bg-white">
        <div className="border-b border-line px-4 py-2.5 text-[11px] font-medium text-ink-soft">
          Point any camera at the QR tag
        </div>
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-night/95">
          <QrPattern seed="qrsafe-demo" className="h-36 w-36 rounded-xl" fg="#F7F8F6" bg="#0D1421" />
          {['left-4 top-4 border-l-2 border-t-2 rounded-tl-lg', 'right-4 top-4 border-r-2 border-t-2 rounded-tr-lg', 'left-4 bottom-4 border-l-2 border-b-2 rounded-bl-lg', 'right-4 bottom-4 border-r-2 border-b-2 rounded-br-lg'].map(
            (pos) => (
              <span key={pos} className={cn('absolute h-8 w-8 border-brand', pos)} />
            ),
          )}
          <div className="scan-beam absolute left-0 top-0 h-10 w-full bg-brand/25" />
        </div>
        <div className="px-4 py-3 text-center text-[11px] text-ink-soft">
          QRSafe opens in the browser - no app required
        </div>
      </div>
    )
  }

  if (stage === 'report') {
    return (
      <div className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-sm font-semibold text-ink">Report a found item</p>
        <div className="rounded-xl border border-line bg-background px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-ink-soft">
            Where did you find it?
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink">
            <MapPin className="size-3.5 text-brand" />
            Nehru Place Metro, Gate 3, New Delhi
          </p>
        </div>
        <div className="rounded-xl border border-line bg-background px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-ink-soft">
            Note to the owner
          </p>
          <p className="mt-1 text-xs text-ink">It is safe with me - has a QR sticker.</p>
        </div>
        <div className="mt-auto flex h-10 items-center justify-center gap-2 rounded-xl bg-brand text-xs font-semibold text-white">
          <Send className="size-3.5" />
          Send report
        </div>
      </div>
    )
  }

  if (stage === 'message') {
    return (
      <div className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-xs font-bold text-brand-strong">
            F
          </span>
          <div>
            <p className="text-xs font-semibold text-ink">Finder</p>
            <p className="text-[10px] text-ink-soft">Anonymous - identity protected</p>
          </div>
        </div>
        <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-secondary px-3 py-2 text-[11px] text-ink">
          Hi! I have the bag with me. Where should I drop it off?
        </div>
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3 py-2 text-[11px] text-white">
          Thank you so much! Could we meet at the metro gate at 6 PM?
        </div>
        <p className="mt-auto flex items-center gap-1.5 text-[10px] text-ink-soft">
          <ShieldCheck className="size-3.5 text-good" />
          Phone numbers and addresses are never exchanged
        </p>
      </div>
    )
  }

  if (stage === 'notify') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-white p-4 text-center">
        <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-night text-white">
          <BellRing className="size-6" />
          <span className="pulse-dot absolute -right-1 -top-1 h-3 w-3 rounded-full bg-warn" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">New found report</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            Office Backpack was reported found near Nehru Place Metro. Tap to
            respond and coordinate the return.
          </p>
        </div>
        <div className="w-full rounded-xl bg-mint px-3 py-2.5 text-[11px] font-semibold text-brand-strong">
          Open recovery case CASE-8F2A
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-white p-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint text-brand-strong">
        <CheckCircle2 className="size-7" />
      </span>
      <div>
        <p className="text-sm font-semibold text-ink">Recovery confirmed</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          The case is closed. Aarav rated the finder 5 stars - kindness,
          documented.
        </p>
      </div>
      <div className="w-full rounded-xl bg-secondary px-3 py-2.5 text-[11px] font-medium text-ink-soft">
        Time from report to reunion: <CountUp to={26} suffix=" hours" duration={1.1} />
      </div>
    </div>
  )
}
