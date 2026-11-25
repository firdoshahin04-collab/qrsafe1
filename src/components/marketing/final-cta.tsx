'use client'

import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/app-store'
import { Reveal } from '@/components/shared/reveal'
import { QrPattern } from '@/components/shared/qr-pattern'

export default function FinalCta() {
  const navigate = useAppStore((s) => s.navigate)
  const reduce = useReducedMotion()

  return (
    <section className="hero-mesh relative overflow-hidden">
      <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          {/* Big gradient panel with animated glow orbs */}
          <div className="surface-night relative overflow-hidden rounded-[2.5rem] border border-white/10 px-6 py-16 text-center shadow-[0_48px_100px_-44px_rgba(13,20,33,0.65)] sm:px-12 lg:py-20">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="float-slow absolute -left-20 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
              <div className="float-slower absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-cyan/20 blur-3xl" />
              <div className="float-slow absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/10 blur-3xl" />
            </div>

            <div className="relative flex flex-col items-center">
              <Reveal>
                <div className="float-slow relative mx-auto w-fit -rotate-6">
                  <div className="rounded-2xl border border-line bg-white p-3.5 shadow-[0_28px_56px_-24px_rgba(16,27,43,0.4)]">
                    <QrPattern seed="qrsafe-identity" className="h-24 w-24 rounded-lg" />
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-brand" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
                        QRSafe
                      </span>
                    </div>
                  </div>
                  <div className="ping-ring absolute inset-0 rounded-2xl border-2 border-brand/30" />
                </div>
              </Reveal>

              <Reveal delay={0.08}>
                <h2 className="font-display mt-10 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
                  Make every connection{' '}
                  <span className="text-gradient-teal">more meaningful.</span>
                </h2>
              </Reveal>

              <Reveal delay={0.14}>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
                  Create your identity. Decide what you share. Stay in control.
                </p>
              </Reveal>

              <Reveal delay={0.2}>
                <motion.div
                  whileHover={reduce ? undefined : { scale: 1.04, y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="mt-8"
                >
                  <Button
                    onClick={() => navigate('auth')}
                    className="group h-12 min-w-[44px] rounded-xl bg-brand px-8 text-base font-semibold text-white shadow-[0_18px_40px_-14px_rgba(18,184,166,0.8)] hover:bg-brand-strong"
                  >
                    Create Your Identity
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Button>
                </motion.div>
                <p className="mt-4 text-xs text-white/50">
                  Free to start - no card required.
                </p>
              </Reveal>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
