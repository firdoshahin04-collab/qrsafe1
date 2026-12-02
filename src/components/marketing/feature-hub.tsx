'use client'

/**
 * FeatureHub — the one-tap launchpad on the home screen.
 * Every QRSafe feature sits on a 3D glass tile: signed-in visitors jump
 * straight into that dashboard section, new visitors are taken to the free
 * signup flow. A featured 3D asset panel anchors the grid.
 */

import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  FolderOpen,
  LayoutDashboard,
  LifeBuoy,
  Package,
  PackageSearch,
  QrCode,
  ScanLine,
  ShieldCheck,
  Siren,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { EASE_OUT, Reveal3D, Tilt3D } from '@/components/shared/reveal'
import { WordReveal } from '@/components/shared/scroll-fx'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { Float3D, Orbit3D } from '@/components/shared/scroll-3d'
import { RealQrImage, useDemoQr } from '@/components/shared/demo-qr'
import { scrollToId } from '@/components/shared/scroll-to'
import { useAppStore } from '@/store/app-store'

type TileView =
  | 'qrs'
  | 'items'
  | 'collections'
  | 'family'
  | 'emergency'
  | 'lost-found'
  | 'orders'
  | 'insights'
  | 'support'

const TILES: Array<{
  view: TileView
  label: string
  copy: string
  Icon: LucideIcon
  accent: string
}> = [
  { view: 'qrs', label: 'QR identities', copy: 'Create & manage every smart tag', Icon: QrCode, accent: 'text-brand' },
  { view: 'items', label: 'My items', copy: 'Belongings linked to their tags', Icon: Package, accent: 'text-cyan' },
  { view: 'collections', label: 'Collections', copy: 'Group travel bags, kits & more', Icon: FolderOpen, accent: 'text-violet' },
  { view: 'family', label: 'Family hub', copy: 'Profiles for the whole household', Icon: Users, accent: 'text-coral' },
  { view: 'emergency', label: 'Emergency ID', copy: 'Life-saving info on one scan', Icon: Siren, accent: 'text-warn' },
  { view: 'lost-found', label: 'Lost & found', copy: 'Recovery network that works', Icon: PackageSearch, accent: 'text-brand' },
  { view: 'orders', label: 'Order tracker', copy: 'Live 3D delivery journeys', Icon: ScanLine, accent: 'text-cyan' },
  { view: 'insights', label: 'Insights', copy: 'Scan trends & analytics', Icon: BarChart3, accent: 'text-violet' },
  { view: 'support', label: 'Support', copy: 'Humans, replies in hours', Icon: LifeBuoy, accent: 'text-good' },
]

export default function FeatureHub() {
  const reduce = useReducedMotion()
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)
  const { data: liveQr, png } = useDemoQr()

  const openTile = (view: TileView) => {
    // Public-capable destinations stay reachable WITHOUT an account - they
    // scroll to their marketing section instead of forcing the signup modal.
    const PUBLIC_TARGETS: Partial<Record<TileView, string>> = {
      'lost-found': 'lost-found',
      support: 'support',
    }
    const publicTarget = PUBLIC_TARGETS[view]
    if (!user && publicTarget) {
      scrollToId(publicTarget)
      return
    }
    if (user) openDashboard(view)
    else openAuth('register')
  }

  return (
    <section id="features" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-28">
      {/* Ambient glows + drifting orbs behind the launchpad */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-16 h-80 w-80 rounded-full bg-brand/12 blur-[110px]" />
        <div className="absolute -right-20 bottom-24 h-96 w-96 rounded-full bg-violet/12 blur-[120px]" />
      </div>
      <FloatingOrbs count={6} className="opacity-50" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <Reveal3D className="mx-auto max-w-2xl text-center">
          <span className="glass-chip inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-brand to-cyan" />
            Feature launchpad
          </span>
          <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            <WordReveal text="Every feature. One tap away." />
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/60">
            No digging through menus. Jump straight into anything QRSafe does -
            your dashboard opens exactly where you need to be.
          </p>
        </Reveal3D>

        {/* Featured 3D asset panel */}
        <Reveal3D lift={44} className="mt-12">
          <Tilt3D max={5} className="rounded-[1.75rem]">
            {/* Interactive tile with rich content (3D components render real
                <div>s inside), so this is a div with role="button" instead of
                a <button> - valid HTML, still keyboard operable. */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => scrollToId('how-it-works')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  scrollToId('how-it-works')
                }
              }}
              className="fx-aurora glass fx-tile group relative block w-full cursor-pointer overflow-hidden rounded-[1.75rem] p-px text-left"
              aria-label="See how scanning works"
            >
              <div className="relative grid items-center gap-6 rounded-[1.7rem] p-6 sm:grid-cols-[1fr_auto] sm:p-8">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
                    The 3D experience
                  </p>
                  <h3 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    See how a scan saves your bag, your pet, your day.
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/60">
                    Six steps from &ldquo;oh no&rdquo; to &ldquo;found it&rdquo; - watch the full journey with
                    live 3D previews, then create your first identity in under 30 seconds.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand to-cyan px-5 py-2.5 text-sm font-semibold text-[#04121a] transition-transform duration-300 group-hover:-translate-y-0.5">
                    <ScanLine className="size-4" aria-hidden />
                    Watch the journey
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
                {/* Live REAL scannable QR tag — orbit rings, floating chips, tilt card */}
                <div className="relative mx-auto w-full max-w-[300px]">
                  <div
                    aria-hidden="true"
                    className="absolute inset-8 rounded-3xl bg-brand/20 blur-2xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -z-[1] -translate-x-1/2 -translate-y-1/2"
                  >
                    <Orbit3D size={340} rings={2} duration={18} className="opacity-60" />
                  </div>
                  <Float3D y={9} rotate={1.6} duration={6}>
                    <Tilt3D max={10} glare>
                      <div className="relative sm:-rotate-3">
                        <div className="qr-paper neon-teal rounded-3xl border border-white/15 p-4 shadow-[0_36px_70px_-28px_rgba(20,217,194,0.55)]">
                          {/* REAL scannable QR — demo identity or company card */}
                          <RealQrImage png={png} className="mx-auto aspect-square w-44 rounded-xl" label="Live scannable QRSafe QR code" />
                          <div className="mt-3 flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <span className="size-2 rounded-full bg-brand pulse-dot" />
                              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink">
                                QRSafe tag
                              </span>
                            </span>
                            <span className="rounded-full bg-mint px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand-strong">
                              Live 3D
                            </span>
                          </div>
                          {/* Printed-paper company strip: real details under the QR */}
                          <div className="mt-2 rounded-lg border border-ink/10 bg-mint/60 px-2.5 py-1.5">
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink">
                              Scan me — I am real
                            </p>
                            <p className="text-[8.5px] leading-tight text-ink-soft">
                              {liveQr?.mode === 'company'
                                ? `${liveQr.company?.site} · ${liveQr.company?.email}`
                                : 'Opens the live demo identity instantly'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Tilt3D>
                  </Float3D>
                  {/* Floating holographic status chips */}
                  <Float3D
                    y={7}
                    rotate={2.4}
                    duration={7}
                    delay={0.6}
                    className="pointer-events-none absolute inset-0 z-10"
                  >
                    <span className="glass-strong absolute -right-3 top-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold text-white neon-teal">
                      <ScanLine className="size-3 text-brand" />
                      Scan verified
                    </span>
                    <span className="glass-strong absolute -left-2 bottom-6 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold text-white neon-violet sm:flex">
                      <ShieldCheck className="size-3 text-violet" />
                      Privacy sealed
                    </span>
                  </Float3D>
                </div>
              </div>
            </div>
          </Tilt3D>
        </Reveal3D>

        {/* Feature tiles grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TILES.map((tile, i) => (
            <motion.div
              key={tile.view}
              initial={reduce ? false : { opacity: 0, y: 30, rotateX: 12, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              viewport={{ once: true, margin: '-48px' }}
              transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE_OUT }}
              style={{ transformPerspective: 1000, willChange: 'transform, opacity' }}
            >
              <Tilt3D max={7} className="h-full">
                <button
                  type="button"
                  onClick={() => openTile(tile.view)}
                  className="fx-tile glass glass-hover group relative flex h-full w-full flex-col items-start gap-3 rounded-3xl border border-white/10 p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  <span className="fx-tile-icon glass-chip flex size-12 items-center justify-center rounded-2xl text-brand neon-teal">
                    <tile.Icon className="size-5" aria-hidden />
                  </span>
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-lg font-semibold tracking-tight text-white">
                      {tile.label}
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="fx-tile-arrow size-4 shrink-0 text-brand"
                    />
                  </span>
                  <span className="text-sm leading-relaxed text-white/55">{tile.copy}</span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-5 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-brand via-cyan to-violet transition-transform duration-500 group-hover:scale-x-100"
                  />
                  {!user ? (
                    <span className="mt-1 rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
                      Free to start
                    </span>
                  ) : null}
                </button>
              </Tilt3D>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
