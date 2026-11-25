'use client'

import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/app-store'
import { Reveal } from '@/components/shared/reveal'
import { QrPattern } from '@/components/shared/qr-pattern'

export default function FinalCta() {
  const navigate = useAppStore((s) => s.navigate)

  return (
    <section className="hero-mesh relative overflow-hidden">
      <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-28">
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
          <h2 className="font-display mt-10 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
            Make every connection <span className="text-gradient">more meaningful.</span>
          </h2>
        </Reveal>

        <Reveal delay={0.14}>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Create your identity. Decide what you share. Stay in control.
          </p>
        </Reveal>

        <Reveal delay={0.2}>
          <Button
            onClick={() => navigate('auth')}
            className="group mt-8 h-12 min-w-[44px] rounded-xl bg-brand px-8 text-base font-semibold text-white shadow-[0_18px_40px_-14px_rgba(18,184,166,0.8)] hover:bg-brand-strong"
          >
            Create Your Identity
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Button>
          <p className="mt-4 text-xs text-ink-soft">
            Free to start - no card required.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
