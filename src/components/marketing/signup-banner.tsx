'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CheckCircle2, LogIn, QrCode, ShieldCheck } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { Tilt3D } from '@/components/shared/reveal'
import { Float3D, Orbit3D } from '@/components/shared/scroll-3d'
import { ScrollScale, Stagger, StaggerItem, WordReveal } from '@/components/shared/scroll-fx'

const BENEFITS = [
  'Free forever plan — no card required',
  'Create your first identity in 30 seconds',
  'Instant scan alerts on your phone',
]

/**
 * Mid-page signup band — gradient-border hero panel on dark glass with
 * nebula glows, a pointer-driven 3D tilt, orbiting glass chips, staggered
 * benefits and a neon fx-btn-primary CTA, plus a quiet sign-in escape
 * hatch for returning users.
 */
export default function SignupBanner() {
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const reduce = useReducedMotion()

  if (user) return null

  return (
    <section aria-label="Create your free account" className="relative px-4 py-10 sm:px-6 lg:px-8">
      <ScrollScale className="relative mx-auto w-full max-w-7xl" from={0.9}>
        <Tilt3D max={4} glare className="relative rounded-3xl">
          {/* Gradient border frame */}
          <div className="fx-border-glow rounded-3xl p-px">
            <div className="glass-strong relative overflow-hidden rounded-[calc(1.5rem-1px)]">
              {/* Nebula glows inside the panel — decorative only */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 -top-28 size-80 rounded-full bg-brand/15 blur-[110px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 -right-20 size-96 rounded-full bg-violet/15 blur-[120px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-1/4 top-0 size-56 rounded-full bg-cyan/10 blur-[100px]"
              />

              {/* Subtle neon grid texture — quiet depth, no noise */}
              <div className="fx-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />

              {/* Orbiting rings — far right, clipped by the panel */}
              <Orbit3D
                size={300}
                rings={2}
                duration={18}
                className="pointer-events-none absolute -right-16 top-1/2 hidden -translate-y-1/2 opacity-45 lg:block"
              />

              {/* Floating glass chips — decorative, pointer-transparent */}
              <Float3D
                duration={6}
                y={8}
                rotate={2}
                className="pointer-events-none absolute right-4 top-4 z-10 max-sm:hidden sm:right-8 sm:top-8"
              >
                <span
                  aria-hidden="true"
                  className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white/85"
                >
                  <QrCode className="size-3.5 text-brand" aria-hidden="true" />
                  Scan to connect
                </span>
              </Float3D>
              <Float3D
                duration={7.5}
                delay={0.9}
                y={8}
                rotate={-2}
                className="pointer-events-none absolute bottom-4 left-4 z-10 max-sm:hidden sm:bottom-8 sm:left-8"
              >
                <span
                  aria-hidden="true"
                  className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white/85"
                >
                  <ShieldCheck className="size-3.5 text-violet" aria-hidden="true" />
                  Family protected
                </span>
              </Float3D>

              <div className="relative z-10 flex flex-col items-start gap-6 px-6 py-9 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-12">
                <div className="max-w-2xl">
                  <p className="glass-chip inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_10px_rgba(20,217,194,0.8)]"
                    />
                    Join 10,000+ users
                  </p>
                  <h2 className="font-display mt-4 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                    <WordReveal text="Create your" />{' '}
                    <span className="text-aurora">
                      <WordReveal text="free account" delay={0.14} />
                    </span>{' '}
                    <WordReveal text="today" delay={0.28} />
                  </h2>
                  <Stagger className="mt-4" gap={0.08}>
                    <ul className="space-y-2">
                      {BENEFITS.map((b) => (
                        <li key={b}>
                          <StaggerItem
                            y={14}
                            className="flex items-center gap-2.5 text-sm font-medium text-white/75 sm:text-[15px]"
                          >
                            <CheckCircle2
                              className="size-4.5 shrink-0 text-brand"
                              aria-hidden="true"
                            />
                            {b}
                          </StaggerItem>
                        </li>
                      ))}
                    </ul>
                  </Stagger>
                </div>

                <div className="flex w-full shrink-0 flex-col gap-3 lg:w-auto lg:items-end">
                  <motion.button
                    type="button"
                    onClick={() => openAuth('register')}
                    whileHover={reduce ? undefined : { scale: 1.02, y: -1 }}
                    whileTap={reduce ? undefined : { scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className="fx-btn-primary group h-12 w-full rounded-full text-base font-bold lg:w-auto"
                  >
                    Sign Up Free
                    <ArrowRight
                      className="size-4.5 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => openAuth('signin')}
                    className="inline-flex min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                  >
                    <LogIn className="size-4" aria-hidden="true" />
                    Already have an account? Sign in
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Tilt3D>
      </ScrollScale>
    </section>
  )
}
