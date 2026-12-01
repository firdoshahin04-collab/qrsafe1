'use client'

import { ArrowRight, BellRing, HeartHandshake, QrCode, ShieldCheck, Zap } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useAppStore } from '@/store/app-store'
import { EASE_OUT, Reveal, Reveal3D, Tilt3D } from '@/components/shared/reveal'
import { ScrollScale, WordReveal } from '@/components/shared/scroll-fx'
import { Float3D } from '@/components/shared/scroll-3d'
import WebGlScene from '@/components/three/webgl-scene'
import { RealQrImage, useDemoQr } from '@/components/shared/demo-qr'

const TRUST_CHIPS = [
  { icon: ShieldCheck, label: 'Privacy-first' },
  { icon: Zap, label: 'Instant alerts' },
  { icon: HeartHandshake, label: 'Human support' },
]

const FLOAT_CHIP_CLASS =
  'inline-flex items-center gap-1.5 rounded-full glass-chip px-3.5 py-2 text-xs font-semibold text-white/80 shadow-lg'

export default function FinalCta() {
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)
  const reduce = useReducedMotion()
  const { data: liveQr, png: qrImage } = useDemoQr()

  return (
    <section className="relative overflow-hidden py-20 lg:py-28">
      {/* Layered nebula glows + faint neon grid behind the finale panel */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="fx-grid absolute inset-0" />
        <div className="absolute -left-20 top-[8%] h-80 w-80 rounded-full bg-brand/15 blur-[110px]" />
        <div className="absolute -right-16 bottom-[6%] h-96 w-96 rounded-full bg-violet/15 blur-[120px]" />
        <div className="absolute left-[45%] top-[55%] h-64 w-64 rounded-full bg-cyan/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6">
        <ScrollScale from={0.95}>
          <Reveal3D lift={44}>
            <Tilt3D max={4} className="rounded-[2rem]">
              {/* Gradient glow border wrapping a deep-space glass panel */}
              <div className="fx-border-glow rounded-[2rem] p-px shadow-[0_50px_120px_-45px_rgba(20,217,194,0.3)]">
                <div className="dk relative overflow-hidden rounded-[31px] bg-[#0a1424] px-6 py-14 text-center shadow-[0_40px_80px_-48px_rgba(0,0,0,0.8)] sm:px-12 lg:py-16">
                  {/* Real three.js finale in its OWN clipped zone ABOVE the
                      content - the WebGL slab can never bleed over the QR
                      card or the headline words below (owner-reported bug). */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden opacity-45 sm:h-48"
                  >
                    <WebGlScene forceLite className="absolute inset-x-0 -top-6 h-56" />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a1424]/20 to-[#0a1424]" />
                  </div>
                  {/* Inner top highlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent"
                  />

                  <div className="relative flex flex-col items-center">
                    {/* REAL scannable QRSafe company QR - same paper-tag design,
                        live payload, never cut or overlapped. */}
                    <Reveal3D>
                      <div className="float-slow relative mx-auto w-fit -rotate-3">
                        <div className="qr-paper neon-teal rounded-2xl border border-white/15 p-3 shadow-[0_28px_56px_-24px_rgba(0,0,0,0.75)]">
                          <RealQrImage
                            png={qrImage}
                            label="Real QRSafe QR code - scan to open QRSafe on your phone"
                            className="h-28 w-28 rounded-lg sm:h-32 sm:w-32"
                          />
                          <div className="mt-2 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-brand" />
                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
                              QRSafe
                            </span>
                          </div>
                        </div>
                        <div className="ping-ring absolute inset-0 rounded-2xl border-2 border-brand/40" />
                      </div>
                    </Reveal3D>

                    {/* Company card details: exactly what a scanner receives */}
                    {liveQr?.mode === 'company' ? (
                      <Reveal delay={0.08}>
                        <p className="mt-4 max-w-xs text-[11px] leading-relaxed text-white/60">
                          <span className="font-semibold text-white/85">
                            Scan to connect with QRSafe
                          </span>
                          <br />
                          {liveQr.company?.site} · {liveQr.company?.email}
                          <br />
                          <span className="text-white/40">
                            {liveQr.company?.madeIn} · Real scannable QR
                          </span>
                        </p>
                      </Reveal>
                    ) : (
                      <Reveal delay={0.08}>
                        <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.16em] text-white/50">
                          Live demo identity - scan me
                        </p>
                      </Reveal>
                    )}

                    <h2 className="font-display mt-6 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
                      <WordReveal text="Make every connection" delay={0.05} />{' '}
                      <motion.span
                        initial={reduce ? false : { opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: '-64px' }}
                        transition={{ duration: 0.6, delay: reduce ? 0 : 0.35, ease: EASE_OUT }}
                        className="text-glow-teal text-brand"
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
                        <button
                          type="button"
                          onClick={() => (user ? openDashboard('qrs') : openAuth('register'))}
                          className="fx-btn-primary group min-w-[44px]"
                        >
                          {user ? 'Create a New QR Identity' : 'Create Your Free Identity'}
                          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </button>
                      </motion.div>
                      <p className="mt-4 text-xs text-white/45">
                        Free to start - no card required.
                      </p>
                      <p className="mt-1.5 text-xs text-white/45">
                        Join free. No hidden charges. Cancel anytime.
                      </p>
                    </Reveal>

                    <Reveal delay={0.26}>
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                        {TRUST_CHIPS.map(({ icon: Icon, label }) => (
                          <span
                            key={label}
                            className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/75"
                          >
                            <Icon className="size-3.5 text-cyan" aria-hidden="true" />
                            {label}
                          </span>
                        ))}
                      </div>
                    </Reveal>
                  </div>

                  {/* Floating glass chips drifting near the panel edges (decorative) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-6 top-6 max-sm:hidden lg:left-10 lg:top-10"
                  >
                    <Float3D y={10} rotate={2.2} duration={6}>
                      <span className={FLOAT_CHIP_CLASS}>
                        <QrCode className="size-3.5 text-brand" />
                        Scan to reconnect
                      </span>
                    </Float3D>
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-6 right-6 max-sm:hidden lg:bottom-10 lg:right-10"
                  >
                    <Float3D y={12} rotate={-2} duration={7.5} delay={0.8}>
                      <span className={FLOAT_CHIP_CLASS}>
                        <BellRing className="size-3.5 text-coral" />
                        Real-time alerts
                      </span>
                    </Float3D>
                  </div>
                </div>
              </div>
            </Tilt3D>
          </Reveal3D>
        </ScrollScale>
      </div>
    </section>
  )
}
