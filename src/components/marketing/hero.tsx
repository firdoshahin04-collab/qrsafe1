'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, MapPin, ShieldCheck, Smartphone } from 'lucide-react'
import HeroScene from './hero-scene'
import { scrollToId } from '@/components/shared/scroll-to'
import { EASE_OUT } from '@/components/shared/reveal'

const TRUST_CHIPS = [
  { icon: ShieldCheck, label: 'Privacy-first by design' },
  { icon: Smartphone, label: 'No app needed to scan' },
  { icon: MapPin, label: 'Made for India' },
]

export default function Hero() {
  const reduce = useReducedMotion()

  const enter = (delay: number) => ({
    initial: reduce ? (false as const) : ({ opacity: 0, y: 18 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay: reduce ? 0 : delay, ease: EASE_OUT },
  })

  return (
    <section id="home" className="hero-mesh relative overflow-hidden">
      <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-6 lg:px-8 lg:pb-24 lg:pt-36">
        <div>
          <motion.div {...enter(0)}>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-mint px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-strong">
              Smart Identity Ecosystem
            </span>
          </motion.div>

          <motion.h1
            {...enter(0.08)}
            className="font-display mt-6 max-w-xl text-5xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl"
          >
            Everything connected.
            <br />
            Your <span className="text-gradient">privacy protected.</span>
          </motion.h1>

          <motion.p
            {...enter(0.16)}
            className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft"
          >
            Give your belongings and emergency identity a smarter way to connect
            people with the information that matters.
          </motion.p>

          <motion.div {...enter(0.24)} className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => scrollToId('products')}
              className="group inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(18,184,166,0.7)] transition-colors hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Explore the Platform
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => scrollToId('how-it-works')}
              className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-line bg-white/80 px-6 text-sm font-semibold text-ink shadow-xs transition-colors hover:border-brand/40 hover:bg-mint/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              See How It Works
            </button>
          </motion.div>

          <motion.div {...enter(0.32)} className="mt-7 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-brand-strong">
              <ShieldCheck className="size-4.5" />
            </span>
            <p className="text-sm text-ink">
              You decide exactly what a stranger sees{' '}
              <span className="font-semibold">- nothing more.</span>
            </p>
          </motion.div>

          <motion.ul
            {...enter(0.4)}
            className="mt-8 flex flex-wrap gap-2"
            aria-label="Trust highlights"
          >
            {TRUST_CHIPS.map((chip) => (
              <li
                key={chip.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3 py-1.5 text-xs font-medium text-ink-soft"
              >
                <chip.icon className="size-3.5 text-brand" />
                {chip.label}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE_OUT }}
          className="relative"
        >
          <HeroScene />
        </motion.div>
      </div>
    </section>
  )
}
