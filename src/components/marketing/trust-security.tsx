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
import { Reveal, Tilt3D } from '@/components/shared/reveal'
import {
  ScrollScale,
  SlideIn,
  Stagger,
  StaggerItem,
  WordReveal,
} from '@/components/shared/scroll-fx'
import { cn } from '@/lib/utils'

interface TrustItem {
  icon: LucideIcon
  title: string
  text: string
  span: string
  accent: string
  large?: boolean
}

const ITEMS: TrustItem[] = [
  {
    icon: KeyRound,
    title: 'Opaque tokens',
    text: 'Every QR carries a random opaque token with no personal data baked in. Guessing a valid identity is computationally impractical.',
    span: 'md:col-span-4',
    accent: 'bg-brand/15 text-brand',
    large: true,
  },
  {
    icon: ServerCog,
    title: 'Server-side privacy enforcement',
    text: 'Hidden fields are stripped on our servers before a scan page is served - never merely hidden in the browser.',
    span: 'md:col-span-2',
    accent: 'bg-violet/20 text-violet',
  },
  {
    icon: CirclePause,
    title: 'Pause or revoke instantly',
    text: 'Freeze any identity in one tap. Scans stop resolving immediately; reactivate whenever you like.',
    span: 'md:col-span-2',
    accent: 'bg-coral/18 text-coral',
  },
  {
    icon: BadgeCheck,
    title: 'Verified domain indicator',
    text: 'Scans resolve only on qrsafe.in. The page shows a verified badge so finders know it is genuine.',
    span: 'md:col-span-2',
    accent: 'bg-cyan/18 text-cyan',
  },
  {
    icon: Lock,
    title: 'Session security',
    text: 'Hashed tokens, short-lived sessions and rate-limited endpoints throughout the platform.',
    span: 'md:col-span-2',
    accent: 'bg-gold/18 text-gold',
  },
]

export default function TrustSecurity() {
  return (
    <section id="security" className="nebula-night relative scroll-mt-24 overflow-hidden">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="float-slow absolute -top-24 right-10 h-72 w-72 rounded-full bg-violet/20 blur-3xl" />
        <div className="float-slower absolute bottom-0 left-10 h-72 w-72 rounded-full bg-brand/12 blur-3xl" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <SlideIn from="left" className="max-w-2xl">
            <span className="relative inline-flex">
              {/* Faint radar pulse behind the eyebrow badge (decorative) */}
              <span
                aria-hidden="true"
                className="ping-ring pointer-events-none absolute inset-0 rounded-full border border-violet/50"
              />
              <span className="relative inline-flex items-center rounded-full border border-brand/40 bg-brand/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                Trust &amp; security
              </span>
            </span>
            <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              <WordReveal text="Security you never have to think about." />
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/60">
              The less we collect, the less can ever leak. QRSafe is engineered
              around that single idea.
            </p>
          </SlideIn>

          {/* Decorative shield panel with a live radar pulse (scroll-scaled) */}
          <ScrollScale from={0.9} className="shrink-0">
            <div
              aria-hidden="true"
              className="relative flex size-28 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.04]"
            >
              <span className="ping-ring pointer-events-none absolute inset-0 rounded-3xl border border-brand/40" />
              <span className="pulse-dot absolute right-3.5 top-3.5 size-2 rounded-full bg-brand" />
              <ShieldCheck className="size-12 text-brand" />
            </div>
          </ScrollScale>
        </div>

        <Stagger className="mt-12 grid gap-4 md:grid-cols-6" gap={0.08}>
          {ITEMS.map((item) => (
            <StaggerItem key={item.title} className={item.span} y={30}>
              <Tilt3D className="h-full rounded-2xl" max={6}>
                <div
                  className={cn(
                    'group flex h-full rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:bg-white/[0.07] hover:shadow-[0_20px_44px_-20px_rgba(18,184,166,0.4)]',
                    item.large && 'gap-5 sm:flex-row sm:items-start',
                  )}
                >
                  <span
                    className={cn(
                      'flex shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:rotate-6 group-hover:scale-110',
                      item.accent,
                      item.large ? 'h-12 w-12' : 'h-10 w-10',
                    )}
                  >
                    <item.icon className={item.large ? 'size-6' : 'size-5'} />
                  </span>
                  <div className={cn(item.large && 'sm:mt-1')}>
                    <h3
                      className={cn(
                        'font-display font-semibold tracking-tight text-white',
                        item.large ? 'text-xl' : 'text-base',
                      )}
                    >
                      {item.title}
                    </h3>
                    <p
                      className={cn(
                        'mt-2 leading-relaxed text-white/55',
                        item.large ? 'max-w-md text-sm' : 'text-[13px]',
                      )}
                    >
                      {item.text}
                    </p>
                  </div>
                </div>
              </Tilt3D>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.2} className="mt-8">
          <p className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-white/50">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            No system is absolutely secure. QRSafe is engineered to minimise
            what can ever leak.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
