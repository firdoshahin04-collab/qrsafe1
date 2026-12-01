'use client'

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { ArrowRight, BellRing, ChevronDown, Fingerprint, LayoutDashboard, MapPin, PlayCircle, ShieldCheck, Smartphone, Sparkles } from 'lucide-react'
import HeroScene from './hero-scene'
import { scrollToId } from '@/components/shared/scroll-to'
import { EASE_OUT, Tilt3D } from '@/components/shared/reveal'
import { Float3D, Marquee3D, ScrollZoom } from '@/components/shared/scroll-3d'
import WebGlScene from '@/components/three/webgl-scene'
import { useAppStore } from '@/store/app-store'
import { CountUp } from '@/components/shared/counter'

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

  // Cinematic scroll exit: the whole hero lifts UP and away with the page
  // (never drifts down over the content below), fading fast enough that the
  // next section's text is always fully readable.
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  const exitY = useTransform(scrollYProgress, [0, 1], [0, -110])
  const exitScale = useTransform(scrollYProgress, [0, 1], [1, 0.94])
  const exitOpacity = useTransform(scrollYProgress, [0, 0.38], [1, 0])
  const exitBlur = useTransform(scrollYProgress, [0, 0.45], ['blur(0px)', 'blur(10px)'])
  const sceneY = useTransform(scrollYProgress, [0, 1], [0, -70])

  const enter = (delay: number) => ({
    initial: reduce ? (false as const) : ({ opacity: 0, y: 18 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay: reduce ? 0 : delay, ease: EASE_OUT },
  })

  const word = (i: number) => ({
    initial: reduce
      ? (false as const)
      : ({ opacity: 0, y: '0.7em', rotateX: -55, filter: 'blur(6px)' } as const),
    animate: { opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' },
    transition: { duration: 0.6, delay: reduce ? 0 : 0.12 + i * 0.06, ease: EASE_OUT },
  })

  return (
    <section id="home" ref={sectionRef} className="relative overflow-hidden">
      {/* Local nebula glows + perspective neon grid floor */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 h-[26rem] w-[46rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px]" />
        <div className="absolute right-[-8rem] top-24 h-72 w-72 rounded-full bg-violet/20 blur-[110px]" />
        <div className="absolute bottom-[-6rem] left-[-6rem] h-80 w-80 rounded-full bg-cyan/10 blur-[110px]" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 opacity-80 bg-[linear-gradient(to_right,rgba(20,217,194,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(20,217,194,0.09)_1px,transparent_1px)] bg-[size:44px_44px] [transform:perspective(700px)_rotateX(62deg)] [transform-origin:center_top] [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_72%)]"
      />

      <motion.div
        style={reduce ? undefined : { y: exitY, scale: exitScale, opacity: exitOpacity, filter: exitBlur }}
        className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-6 lg:px-8 lg:pb-28 lg:pt-14"
      >
        <div className="relative min-w-0">
          <div className="relative min-w-0">
            <motion.div {...enter(0)}>
              <span className="glass-chip inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
                <span aria-hidden="true" className="relative flex size-2">
                  <span className="ping-ring absolute inline-flex h-full w-full rounded-full bg-brand" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand" />
                </span>
                <Sparkles className="size-3.5" aria-hidden="true" />
                Smart Identity Ecosystem
              </span>
            </motion.div>

            <motion.h1
              {...enter(0.08)}
              className="font-display mt-7 max-w-xl text-[2.6rem] font-semibold leading-[1.04] tracking-tight break-words text-white sm:text-6xl lg:text-[4.1rem]"
              style={{ perspective: 800 }}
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
              className="mt-6 max-w-xl text-lg leading-relaxed text-white/65"
            >
              Give your belongings and emergency identity a smarter way to connect
              people with the information that matters.
            </motion.p>

            <motion.div {...enter(0.24)} className="mt-9 flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                onClick={() => (user ? openDashboard() : openAuth('register'))}
                whileHover={reduce ? undefined : { scale: 1.045 }}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                className="fx-btn-primary group"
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
                className="fx-btn-ghost"
              >
                <PlayCircle className="size-4" aria-hidden="true" />
                See How It Works
              </button>
            </motion.div>

            <motion.p
              {...enter(0.28)}
              className="mt-4 flex items-center gap-1.5 text-xs text-white/50"
            >
              <Smartphone className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
              No app needed - works with any phone camera
            </motion.p>

            <motion.div {...enter(0.32)} className="mt-8 flex items-center gap-3">
              <span className="glass-chip flex size-10 shrink-0 items-center justify-center rounded-xl text-brand neon-teal">
                <ShieldCheck className="size-5" />
              </span>
              <p className="text-sm text-white/85">
                You decide exactly what a stranger sees{' '}
                <span className="font-semibold text-white">- nothing more.</span>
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
                  className="glass-chip glass-hover inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/70 hover:text-white"
                >
                  <chip.icon className="size-3.5 text-brand" />
                  {chip.label}
                </motion.li>
              ))}
            </motion.ul>

            {/* Live count-up stats in floating glass tiles */}
            <motion.dl
              {...enter(0.44)}
              className="mt-9 grid max-w-md grid-cols-3 gap-3"
              aria-label="Platform statistics"
            >
              {HERO_STATS.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  animate={reduce ? undefined : { y: [0, -5, 0] }}
                  transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.8 }}
                  className="glass glass-hover rounded-2xl px-3.5 py-3.5"
                >
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-display text-glow-teal text-xl font-bold tracking-tight text-white sm:text-2xl">
                    <CountUp to={stat.to} suffix={stat.suffix} />
                  </dd>
                  <dd className="mt-0.5 text-[11px] font-medium leading-tight text-white/50">
                    {stat.label}
                  </dd>
                </motion.div>
              ))}
            </motion.dl>
          </div>
        </div>

        {/* 3D holographic scene: orbit rings + tilt mockup + neon chips */}
        <ScrollZoom from={0.9} blur={6}>
          <motion.div style={reduce ? undefined : { y: sceneY }} className="relative isolate">
            <motion.div
              initial={reduce ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15, ease: EASE_OUT }}
              className="relative isolate"
            >
              {/* Holographic rings + deep glow behind the device */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -z-20 size-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/15 blur-[90px]"
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -z-20 size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet/10 blur-[110px]"
              />
              {/* Real WebGL stage: three.js holographic QR slab, orbit rings,
                  glass shards and particles behind the device mockup. */}
              <WebGlScene className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 sm:h-[40rem] sm:w-[40rem]" />

              {/* Floating holographic status chips */}
              <Float3D
                y={8}
                rotate={1.6}
                duration={6}
                className="pointer-events-none absolute inset-0 z-20"
              >
                <div
                  aria-hidden="true"
                  className="glass-strong absolute -top-2 right-0 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white neon-teal sm:-right-2"
                >
                  <ShieldCheck className="size-4 text-brand" />
                  Scan verified
                </div>
                <div
                  aria-hidden="true"
                  className="glass-strong absolute bottom-6 left-0 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white neon-violet sm:-left-2 sm:bottom-20"
                >
                  <BellRing className="size-4 text-violet" />
                  Family notified
                </div>
                <div
                  aria-hidden="true"
                  className="glass-strong absolute right-4 bottom-16 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white sm:flex"
                >
                  <Fingerprint className="size-4 text-cyan" />
                  Identity sealed
                </div>
              </Float3D>

              {/* Device mockup: scroll zoom > gentle float > mouse-follow tilt */}
              <Float3D y={10} rotate={1.2} duration={7}>
                <Tilt3D max={9} glare>
                  <HeroScene />
                </Tilt3D>
              </Float3D>
            </motion.div>
          </motion.div>
        </ScrollZoom>
      </motion.div>

      {/* 3D-tilted trust marquee along the hero base */}
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.8 }}
        className="relative pb-10 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
      >
        <Marquee3D
          items={TRUST_MARQUEE.map((t) => (
            <span key={t} className="glass-chip mx-2 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand shadow-[0_0_8px_rgba(20,217,194,0.9)]" />
              <span className="whitespace-nowrap">{t}</span>
            </span>
          ))}
          duration={42}
          className="w-full overflow-hidden"
        />
      </motion.div>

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
          className="glass-chip flex h-9 w-9 items-center justify-center rounded-full text-white/60"
        >
          <ChevronDown className="size-4" />
        </motion.div>
      </motion.div>
    </section>
  )
}
