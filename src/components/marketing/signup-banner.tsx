'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CheckCircle2, LogIn, QrCode, ShieldCheck } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { Reveal, Tilt3D } from '@/components/shared/reveal'
import { Float3D } from '@/components/shared/scroll-3d'
import { Stagger, StaggerItem } from '@/components/shared/scroll-fx'

const BENEFITS = [
  'Free forever plan — no card required',
  'Create your first identity in 30 seconds',
  'Instant scan alerts on your phone',
]

/**
 * Mid-page signup band — brand-gradient panel with a subtle pointer-driven
 * 3D tilt, glassy floating chips, staggered benefits and a high-contrast
 * white CTA, plus a quiet sign-in escape hatch for returning users.
 */
export default function SignupBanner() {
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const reduce = useReducedMotion()

  if (user) return null

  return (
    <section aria-label="Create your free account" className="relative px-4 py-10 sm:px-6 lg:px-8">
      <Reveal>
        <Tilt3D max={4} glare className="relative mx-auto w-full max-w-7xl rounded-[2rem]">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-strong via-brand to-cyan shadow-[0_32px_70px_-40px_rgba(16,27,43,0.65)]">
            {/* Subtle grid texture, matching the hero — quiet depth, no neon */}
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
                backgroundSize: '44px 44px',
                maskImage: 'radial-gradient(ellipse 70% 80% at 70% 20%, black 40%, transparent 100%)',
              }}
              aria-hidden="true"
            />

            {/* Floating glass chips — decorative, pointer-transparent, clipped by the card */}
            <Float3D
              duration={6}
              y={8}
              rotate={2}
              className="pointer-events-none absolute right-4 top-4 max-sm:hidden sm:right-8 sm:top-8"
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur"
              >
                <QrCode className="size-3.5" aria-hidden="true" />
                Scan to connect
              </span>
            </Float3D>
            <Float3D
              duration={7.5}
              delay={0.9}
              y={8}
              rotate={-2}
              className="pointer-events-none absolute bottom-4 left-4 max-sm:hidden sm:bottom-8 sm:left-8"
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur"
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Family protected
              </span>
            </Float3D>

            <div className="relative flex flex-col items-start gap-6 px-6 py-9 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-12">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                  <span aria-hidden="true" className="h-px w-8 bg-white/70" />
                  Join 10,000+ users
                </p>
                <h2 className="font-display mt-3 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                  Create your free account today
                </h2>
                <Stagger className="mt-4" gap={0.08}>
                  <ul className="space-y-2">
                    {BENEFITS.map((b) => (
                      <li key={b}>
                        <StaggerItem
                          y={14}
                          className="flex items-center gap-2.5 text-sm font-medium text-white/85 sm:text-[15px]"
                        >
                          <CheckCircle2 className="size-4.5 shrink-0 text-white" aria-hidden="true" />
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
                  className="group inline-flex h-12 w-full min-w-[44px] items-center justify-center gap-2 rounded-lg bg-white px-8 text-base font-bold text-ink shadow-sm transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/40 lg:w-auto"
                >
                  Sign Up Free
                  <ArrowRight className="size-4.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </motion.button>
                <button
                  type="button"
                  onClick={() => openAuth('signin')}
                  className="inline-flex min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  Already have an account? Sign in
                </button>
              </div>
            </div>
          </div>
        </Tilt3D>
      </Reveal>
    </section>
  )
}
