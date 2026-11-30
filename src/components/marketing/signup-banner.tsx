'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CheckCircle2, LogIn, Sparkles } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { Reveal } from '@/components/shared/reveal'

const BENEFITS = [
  'Free forever plan — no card required',
  'Create your first identity in 30 seconds',
  'Instant scan alerts on your phone',
]

/**
 * Amazon / Flipkart-style mid-page signup band. Big, unmissable,
 * thumb-friendly: primary "Create free account" plus a quiet sign-in
 * escape hatch for returning users.
 */
export default function SignupBanner() {
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)
  const reduce = useReducedMotion()

  if (user) return null

  return (
    <section aria-label="Create your free account" className="relative px-4 py-8 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative mx-auto w-full max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-r from-brand-strong via-brand to-cyan shadow-[0_40px_90px_-40px_rgba(18,184,166,0.75)]">
          {/* Decorative floating dots (hidden for reduced motion) */}
          {!reduce && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <motion.div
                className="absolute -left-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
                animate={{ y: [0, 22, 0], x: [0, 14, 0] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="absolute -bottom-20 right-10 h-64 w-64 rounded-full bg-white/10 blur-2xl"
                animate={{ y: [0, -18, 0], x: [0, -12, 0] }}
                transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 1.6 }}
              />
            </div>
          )}

          <div className="relative flex flex-col items-start gap-6 px-6 py-9 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-12">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Join 10,000+ users
              </p>
              <h2 className="font-display mt-3 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                Create your free account today
              </h2>
              <ul className="mt-4 space-y-2">
                {BENEFITS.map((b, i) => (
                  <motion.li
                    key={b}
                    initial={reduce ? false : { opacity: 0, x: -14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.15 + i * 0.08, ease: 'easeOut' }}
                    className="flex items-center gap-2 text-sm font-medium text-white/90 sm:text-[15px]"
                  >
                    <CheckCircle2 className="size-4.5 shrink-0 text-white" aria-hidden="true" />
                    {b}
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-3 lg:w-auto lg:items-end">
              <motion.button
                type="button"
                onClick={() => openAuth('register')}
                whileHover={reduce ? undefined : { scale: 1.04, y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                className="group inline-flex h-13 w-full min-w-[44px] items-center justify-center gap-2 rounded-2xl bg-white px-8 py-3.5 text-base font-bold text-brand-strong shadow-[0_18px_40px_-14px_rgba(16,27,43,0.45)] transition-shadow hover:shadow-[0_24px_52px_-16px_rgba(16,27,43,0.55)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/60 lg:w-auto"
              >
                Sign Up Free
                <ArrowRight className="size-4.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </motion.button>
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="inline-flex min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white/90 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <LogIn className="size-4" aria-hidden="true" />
                Already have an account? Sign in
              </button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
