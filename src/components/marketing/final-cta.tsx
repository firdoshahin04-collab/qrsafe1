'use client'

import { ArrowRight, HeartHandshake, ShieldCheck, Zap } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/app-store'
import { EASE_OUT, Reveal, Reveal3D } from '@/components/shared/reveal'
import { ScrollScale, WordReveal } from '@/components/shared/scroll-fx'
import { QrPattern } from '@/components/shared/qr-pattern'

const TRUST_CHIPS = [
  { icon: ShieldCheck, label: 'Privacy-first' },
  { icon: Zap, label: 'Instant alerts' },
  { icon: HeartHandshake, label: 'Human support' },
]

export default function FinalCta() {
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)
  const reduce = useReducedMotion()

  return (
    <section className="hero-mesh relative overflow-hidden">
      <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 lg:py-28">
        <ScrollScale from={0.9}>
          <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-16 text-center shadow-[0_40px_80px_-48px_rgba(16,27,43,0.5)] sm:px-12 lg:py-20">
            <div className="relative flex flex-col items-center">
              <Reveal3D>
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
              </Reveal3D>

              <h2 className="font-display mt-10 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
                <WordReveal text="Make every connection" delay={0.05} />{' '}
                <motion.span
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-64px' }}
                  transition={{ duration: 0.6, delay: reduce ? 0 : 0.35, ease: EASE_OUT }}
                  className="text-brand"
                >
                  more meaningful.
                </motion.span>
              </h2>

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
                    onClick={() => (user ? openDashboard('qrs') : openAuth('register'))}
                    className="group h-12 min-w-[44px] rounded-lg bg-white px-8 text-base font-semibold text-ink transition-colors hover:bg-white/90"
                  >
                    {user ? 'Create a New QR Identity' : 'Create Your Free Identity'}
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Button>
                </motion.div>
                <p className="mt-4 text-xs text-white/50">
                  Free to start - no card required.
                </p>
                <p className="mt-1.5 text-xs text-white/50">
                  Join free. No hidden charges. Cancel anytime.
                </p>
              </Reveal>

              <Reveal delay={0.26}>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  {TRUST_CHIPS.map(({ icon: Icon, label }) => (
                    <span
                      key={label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/80 backdrop-blur"
                    >
                      <Icon className="size-3.5 text-cyan" aria-hidden="true" />
                      {label}
                    </span>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </ScrollScale>
      </div>
    </section>
  )
}
