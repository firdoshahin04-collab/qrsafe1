'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronDown, LayoutDashboard, MapPin, ShieldCheck, Smartphone, Sparkles } from 'lucide-react'
import HeroScene from './hero-scene'
import { scrollToId } from '@/components/shared/scroll-to'
import { EASE_OUT } from '@/components/shared/reveal'
import { useAppStore } from '@/store/app-store'
import { CountUp } from '@/components/shared/counter'
import { SpotlightCard } from '@/components/shared/spotlight-card'

const TRUST_CHIPS = [
  { icon: ShieldCheck, label: 'Privacy-first by design' },
  { icon: Smartphone, label: 'No app needed to scan' },
  { icon: MapPin, label: 'Made for India' },
]

const TRUST_MARQUEE = [
  '10,000+ scans resolved',
  'Made in India',
  'Server-side privacy',
  'No app needed to scan',
  'Free to start',
]

const HERO_STATS = [
  { to: 10000, suffix: '+', label: 'scans resolved' },
  { to: 30, suffix: 's', label: 'to create an identity' },
  { to: 100, suffix: '%', label: 'private by design' },
]

export default function Hero() {
  const reduce = useReducedMotion()
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)

  const enter = (delay: number) => ({
    initial: reduce ? (false as const) : ({ opacity: 0, y: 18 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay: reduce ? 0 : delay, ease: EASE_OUT },
  })

  const word = (i: number) => ({
    initial: reduce ? (false as const) : ({ opacity: 0, y: '0.7em', rotateX: -72, z: -40 } as const),
    animate: { opacity: 1, y: 0, rotateX: 0, z: 0 },
    transition: { duration: 0.62, delay: reduce ? 0 : 0.12 + i * 0.06, ease: EASE_OUT },
  })

  return (
    <section id="home" className="hero-night relative overflow-hidden">
      <div className="grid-texture-night pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-6 lg:px-8 lg:pb-24 lg:pt-36">
        <div className="relative min-w-0">
          {/* Slow animated gradient wash behind the headline (mint / cyan / brand).
              Hidden on small screens: large blurred layers are expensive to paint on phones. */}
          {!reduce && (
            <div className="pointer-events-none absolute -inset-x-10 -top-12 bottom-0 hidden sm:block" aria-hidden="true">
              <motion.div
                className="absolute -left-6 top-0 h-72 w-72 rounded-full bg-brand/20 blur-[90px]"
                animate={{ x: [0, 30, -14, 0], y: [0, -18, 12, 0], scale: [1, 1.12, 0.96, 1] }}
                transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="absolute right-2 top-1/3 h-64 w-64 rounded-full bg-cyan/20 blur-[90px]"
                animate={{ x: [0, -26, 14, 0], y: [0, 16, -12, 0], scale: [1, 0.94, 1.08, 1] }}
                transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
              />
              <motion.div
                className="absolute bottom-0 left-1/3 h-52 w-52 rounded-full bg-mint/70 blur-[80px]"
                animate={{ x: [0, 18, -20, 0], y: [0, -12, 8, 0] }}
                transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
              />
            </div>
          )}

          <div className="relative min-w-0">
            <motion.div {...enter(0)}>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand shadow-[0_8px_24px_-10px_rgba(18,184,166,0.5)]">
                <Sparkles className="size-3.5" />
                Smart Identity Ecosystem
              </span>
            </motion.div>

            <motion.h1
              {...enter(0.08)}
              className="font-display text-glow-white mt-6 max-w-xl text-[2.5rem] font-semibold leading-[1.05] tracking-tight break-words text-white sm:text-6xl"
              style={{ perspective: 900, transformStyle: 'preserve-3d' }}
            >
              <span className="block">
                {['Everything', 'connected.'].map((w, i) => (
                  <motion.span key={w} {...word(i)} className="mr-[0.26em] inline-block will-change-transform">
                    {w}
                  </motion.span>
                ))}
              </span>
              <span className="block">
                <motion.span {...word(2)} className="mr-[0.26em] inline-block will-change-transform">
                  Your
                </motion.span>
                <motion.span {...word(3)} className="text-aurora mr-[0.26em] inline-block will-change-transform">
                  privacy
                </motion.span>
                <motion.span {...word(4)} className="text-aurora inline-block will-change-transform">
                  protected.
                </motion.span>
              </span>
            </motion.h1>

            <motion.p
              {...enter(0.16)}
              className="mt-6 max-w-xl text-lg leading-relaxed text-white/60"
            >
              Give your belongings and emergency identity a smarter way to connect
              people with the information that matters.
            </motion.p>

            <motion.div {...enter(0.24)} className="mt-8 flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                onClick={() => (user ? openDashboard() : openAuth('register'))}
                whileHover={reduce ? undefined : { scale: 1.045, y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                className="btn-3d group inline-flex h-12 min-w-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-brand-strong px-6 text-sm font-semibold text-white glow-brand transition-shadow hover:shadow-[0_22px_54px_-14px_rgba(18,184,166,0.75)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {user ? (
                  <>
                    <LayoutDashboard className="size-4" />
                    Open Dashboard
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    Create free account
                  </>
                )}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>
              <button
                type="button"
                onClick={() => scrollToId('how-it-works')}
                className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:border-brand/40 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                See How It Works
              </button>
            </motion.div>

            <motion.div {...enter(0.32)} className="mt-7 flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
                <ShieldCheck className="size-4.5" />
              </span>
              <p className="text-sm text-white/80">
                You decide exactly what a stranger sees{' '}
                <span className="font-semibold">- nothing more.</span>
              </p>
            </motion.div>

            <motion.ul
              {...enter(0.4)}
              className="mt-8 flex flex-wrap gap-2"
              aria-label="Trust highlights"
            >
              {TRUST_CHIPS.map((chip, i) => (
                <motion.li
                  key={chip.label}
                  initial={reduce ? false : { opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, delay: reduce ? 0 : 0.42 + i * 0.07, ease: EASE_OUT }}
                  className="night-glass inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium text-white/70 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:text-white hover:shadow-md"
                >
                  <chip.icon className="size-3.5 text-brand" />
                  {chip.label}
                </motion.li>
              ))}
            </motion.ul>

            {/* Live count-up stats for instant trust */}
            <motion.dl
              {...enter(0.44)}
              className="mt-8 grid max-w-md grid-cols-3 gap-3"
              aria-label="Platform statistics"
            >
              {HERO_STATS.map((stat) => (
                <SpotlightCard
                  key={stat.label}
                  className="night-card rounded-2xl px-3.5 py-3 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)]"
                >
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                    <CountUp to={stat.to} suffix={stat.suffix} />
                  </dd>
                  <dd className="mt-0.5 text-[11px] font-medium leading-tight text-white/50">
                    {stat.label}
                  </dd>
                </SpotlightCard>
              ))}
            </motion.dl>

            {/* Infinite trust ticker */}
            <motion.div {...enter(0.48)} className="mt-10">
              <div
                className="night-glass min-w-0 overflow-hidden rounded-2xl border py-3.5 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
                aria-label="Trust highlights ticker"
              >
                <motion.div
                  className="flex w-max items-center"
                  {...(reduce
                    ? {}
                    : {
                        animate: { x: ['0%', '-50%'] },
                        transition: { duration: 26, ease: 'linear', repeat: Infinity },
                      })}
                >
                  {(reduce ? TRUST_MARQUEE : [...TRUST_MARQUEE, ...TRUST_MARQUEE]).map((t, i) => (
                    <span
                      key={`${t}-${i}`}
                      className="inline-flex items-center gap-5 pr-5 text-xs font-semibold uppercase tracking-[0.14em] text-white/50"
                    >
                      <span className="whitespace-nowrap">{t}</span>
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-brand/50" />
                    </span>
                  ))}
                </motion.div>
              </div>
            </motion.div>
          </div>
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

      {/* Scroll cue */}
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.6 }}
        className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 lg:flex"
        aria-hidden="true"
      >
        <motion.div
          animate={reduce ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="night-glass flex h-9 w-9 items-center justify-center rounded-full border text-white/70 shadow-sm"
        >
          <ChevronDown className="size-4" />
        </motion.div>
      </motion.div>
    </section>
  )
}
