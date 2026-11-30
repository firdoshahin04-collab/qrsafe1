'use client'

import {
  BadgeCheck,
  CirclePause,
  Info,
  KeyRound,
  Lock,
  ServerCog,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { Reveal } from '@/components/shared/reveal'
import { ScrollScale, SlideIn, WordReveal } from '@/components/shared/scroll-fx'
import { Orbit3D, ScrollStack } from '@/components/shared/scroll-3d'
import { cn } from '@/lib/utils'

interface TrustItem {
  icon: LucideIcon
  title: string
  text: string
  accent: string
}

const ITEMS: TrustItem[] = [
  {
    icon: KeyRound,
    title: 'Opaque tokens',
    text: 'Every QR carries a random opaque token with no personal data baked in. Guessing a valid identity is computationally impractical.',
    accent: 'bg-brand/15 text-brand',
  },
  {
    icon: ServerCog,
    title: 'Server-side privacy enforcement',
    text: 'Hidden fields are stripped on our servers before a scan page is served - never merely hidden in the browser.',
    accent: 'bg-violet/20 text-violet',
  },
  {
    icon: CirclePause,
    title: 'Pause or revoke instantly',
    text: 'Freeze any identity in one tap. Scans stop resolving immediately; reactivate whenever you like.',
    accent: 'bg-coral/18 text-coral',
  },
  {
    icon: BadgeCheck,
    title: 'Verified domain indicator',
    text: 'Scans resolve only on qrsafe.in. The page shows a verified badge so finders know it is genuine.',
    accent: 'bg-cyan/18 text-cyan',
  },
  {
    icon: Lock,
    title: 'Session security',
    text: 'Hashed tokens, short-lived sessions and rate-limited endpoints throughout the platform.',
    accent: 'bg-gold/18 text-gold',
  },
]

const STACK_CARD_CLASS = 'rounded-2xl border border-line bg-white p-6 shadow-sm'

function TrustCard({ item }: { item: TrustItem }) {
  return (
    <div className="flex items-start gap-4 sm:gap-5">
      <span
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12',
          item.accent,
        )}
      >
        <item.icon className="size-5 sm:size-6" />
      </span>
      <div>
        <h3 className="font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
          {item.title}
        </h3>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">{item.text}</p>
      </div>
    </div>
  )
}

export default function TrustSecurity() {
  const stackCards = ITEMS.map((item) => <TrustCard key={item.title} item={item} />)

  return (
    <section id="security" className="relative scroll-mt-24 bg-ink">
      <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <SlideIn from="left" className="max-w-2xl">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              <span aria-hidden="true" className="h-px w-8 bg-white/40" />
              Trust &amp; security
            </span>
            <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              <WordReveal text="Security you never have to think about." />
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/60">
              The less we collect, the less can ever leak. QRSafe is engineered
              around that single idea.
            </p>
          </SlideIn>

          {/* Decorative shield panel with a live radar pulse, wrapped by an orbit ring (scroll-scaled) */}
          <ScrollScale from={0.9} className="mx-auto shrink-0 lg:mx-0">
            <div className="relative grid size-60 place-items-center">
              <Orbit3D
                size={240}
                rings={1}
                duration={15}
                className="pointer-events-none absolute inset-0"
              />
              <div
                aria-hidden="true"
                className="relative z-10 flex size-28 items-center justify-center rounded-3xl border border-white/10 bg-white/5"
              >
                <span className="ping-ring pointer-events-none absolute inset-0 rounded-3xl border border-brand/40" />
                <span className="pulse-dot absolute right-3.5 top-3.5 size-2 rounded-full bg-brand" />
                <ShieldCheck className="size-12 text-brand" />
              </div>
            </div>
          </ScrollScale>
        </div>

        {/* Sticky stacking panels: each card pins and the next folds over it while scrolling */}
        <ScrollStack
          cards={stackCards}
          className="mx-auto mt-14 w-full max-w-3xl"
          cardClassName={STACK_CARD_CLASS}
          stickyOffset={104}
        />

        <Reveal delay={0.2} className="mt-8">
          <p className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs leading-relaxed text-white/50">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            No system is absolutely secure. QRSafe is engineered to minimise
            what can ever leak.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
