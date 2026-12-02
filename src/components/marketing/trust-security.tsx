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
import { AuroraBlobs, Reveal, Tilt3D } from '@/components/shared/reveal'
import { ScrollScale } from '@/components/shared/scroll-fx'
import { SlideIn, WordReveal } from '@/components/shared/scroll-fx'
import { Float3D, Orbit3D, PerspectiveGrid, ScrollStack } from '@/components/shared/scroll-3d'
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
    accent: 'text-brand',
  },
  {
    icon: ServerCog,
    title: 'Server-side privacy enforcement',
    text: 'Hidden fields are stripped on our servers before a scan page is served - never merely hidden in the browser.',
    accent: 'text-violet',
  },
  {
    icon: CirclePause,
    title: 'Pause or revoke instantly',
    text: 'Freeze any identity in one tap. Scans stop resolving immediately; reactivate whenever you like.',
    accent: 'text-coral',
  },
  {
    icon: BadgeCheck,
    title: 'Verified domain indicator',
    text: 'Scans resolve only on qrsafe.in. The page shows a verified badge so finders know it is genuine.',
    accent: 'text-cyan',
  },
  {
    icon: Lock,
    title: 'Session security',
    text: 'Hashed tokens, short-lived sessions and rate-limited endpoints throughout the platform.',
    accent: 'text-gold',
  },
]

const STACK_CARD_CLASS =
  // OPAQUE dark glass (dk): the sticky stack pins card N while card N+1 slides
  // over it - with translucent cards the pinned card's text bled through and
  // the words visually overlapped (owner-reported bug). A solid panel keeps
  // the stack effect while text stays perfectly readable in BOTH themes.
  'dk relative overflow-hidden rounded-2xl border border-white/12 bg-[#0a1424]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_28px_70px_-30px_rgba(0,0,0,0.9)]'

function TrustCard({ item }: { item: TrustItem }) {
  return (
    <Tilt3D max={5} className="h-full">
      <div className="flex items-start gap-4 sm:gap-5">
        <span
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.07] sm:h-12 sm:w-12',
            item.accent,
          )}
        >
          <item.icon className="size-5 sm:size-6" />
        </span>
        <div>
          <h3 className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
            {item.title}
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">{item.text}</p>
        </div>
      </div>
    </Tilt3D>
  )
}

/** Small glowing glass badge floating around the shield hero. */
function FloatBadge({ label }: { label: string }) {
  return (
    <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white/80">
      <span className="pulse-dot size-1.5 rounded-full bg-brand" aria-hidden="true" />
      {label}
    </span>
  )
}

export default function TrustSecurity() {
  const stackCards = ITEMS.map((item) => <TrustCard key={item.title} item={item} />)

  return (
    <section id="security" className="relative scroll-mt-24 overflow-hidden">
      <AuroraBlobs variant="violet" />
      {/* Decorative glow blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 max-sm:hidden">
        <div className="absolute -left-20 top-40 size-72 rounded-full bg-brand/15 blur-[110px]" />
        <div className="absolute right-0 bottom-24 size-80 rounded-full bg-violet/12 blur-[110px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <SlideIn from="left" className="max-w-2xl">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              <span aria-hidden="true" className="h-px w-8 bg-brand" />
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

          {/* Decorative shield hero: neon shield tile inside a 3D orbit ring,
              wrapped by an scroll-scaled plane, with floating glass badges. */}
          <ScrollScale from={0.9} className="mx-auto shrink-0 lg:mx-0">
            <div className="relative grid size-60 place-items-center">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-brand/15 blur-[110px]"
              />
              <Orbit3D
                size={240}
                rings={1}
                duration={15}
                className="pointer-events-none absolute inset-0"
              />
              <div className="absolute -right-2 top-0 z-20 hidden sm:block">
                <Float3D y={8} duration={5}>
                  <FloatBadge label="AES encrypted" />
                </Float3D>
              </div>
              <div className="absolute -left-4 bottom-2 z-20 hidden sm:block">
                <Float3D y={10} rotate={-2} duration={6} delay={1.2}>
                  <FloatBadge label="Audit chain" />
                </Float3D>
              </div>
              <div className="neon-teal relative z-10 flex size-28 items-center justify-center rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">
                <span className="ping-ring pointer-events-none absolute inset-0 rounded-3xl border border-brand/40" />
                <span className="pulse-dot absolute right-3.5 top-3.5 size-2 rounded-full bg-brand" />
                <ShieldCheck className="size-12 text-brand" />
              </div>
            </div>
          </ScrollScale>
        </div>

        {/* Sticky stacking glass panels: each card pins and the next folds over
            it while scrolling. Cards are OPAQUE dark glass so the pinned card's
            words can never bleed through the card sliding above (owner bug). */}
        <PerspectiveGrid className="mx-auto mt-14 w-full max-w-3xl">
          <ScrollStack
            cards={stackCards}
            className="w-full"
            cardClassName={STACK_CARD_CLASS}
            stickyOffset={104}
          />
        </PerspectiveGrid>

        <Reveal delay={0.2} className="mt-8">
          <p className="glass-chip flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs leading-relaxed text-white/50">
            <Info className="mt-0.5 size-3.5 shrink-0 text-brand" />
            No system is absolutely secure. QRSafe is engineered to minimise
            what can ever leak.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
