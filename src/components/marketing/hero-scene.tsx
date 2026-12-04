'use client'

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  BellRing,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Signal,
  Wifi,
} from 'lucide-react'
import { useRef } from 'react'
import { BrandMark } from '@/components/shared/brand-mark'
import { RealQrImage, useDemoQr } from '@/components/shared/demo-qr'
import { Float3D } from '@/components/shared/scroll-3d'

interface DemoQr {
  available?: boolean
  png?: string
  token?: string
  scanUrl?: string
}

/**
 * Signature homepage visual: CSS-3D scene with a floating holographic phone
 * showing a real public-profile preview, a genuine QR identity tag (fetched
 * live, gradient-border glass card), an inline emergency chip and ambient
 * depth. Mouse + scroll parallax, fully static when prefers-reduced-motion
 * is set.
 */
export default function HeroScene() {
  const reduce = useReducedMotion()
  const sceneRef = useRef<HTMLDivElement>(null)
  // Single shared fetch (module-cached inside useDemoQr) - the old separate
  // useApi call here duplicated the request AND missed the ?origin= param.
  const { data: liveQr, png: qrImage } = useDemoQr()
  const data = liveQr

  // Mouse parallax -> gentle spring rotation of the whole scene.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), {
    stiffness: 110,
    damping: 18,
  })
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), {
    stiffness: 110,
    damping: 18,
  })

  // Scroll parallax -> layers drift at different speeds.
  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ['start end', 'end start'],
  })
  const phoneY = useTransform(scrollYProgress, [0, 1], [26, -34])
  const tagY = useTransform(scrollYProgress, [0, 1], [58, -66])
  const tagRotate = useTransform(scrollYProgress, [0, 1], [-4, 3])
  const phoneRotate = useTransform(scrollYProgress, [0, 1], [0, -4])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    const rect = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - rect.left) / rect.width - 0.5)
    my.set((e.clientY - rect.top) / rect.height - 0.5)
  }
  const handlePointerLeave = () => {
    mx.set(0)
    my.set(0)
  }

  const motion3d = reduce ? {} : { rotateX, rotateY }

  return (
    <div className="relative mx-auto w-full max-w-[540px] select-none">
      <div
        ref={sceneRef}
        className="relative h-[440px] sm:h-[560px]"
        style={{ perspective: 1200 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-hidden="true"
      >
      {/* Teal nebula glow behind the device */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/15 blur-[70px] sm:blur-[110px]"
      />

      {/* Ambient rings behind the phone */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -ml-[210px] -mt-[210px] h-[420px] w-[420px] rounded-full border border-brand/25" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -ml-[265px] -mt-[265px] h-[530px] w-[530px] rounded-full border border-white/10" />
      {!reduce && (
        <div className="ping-ring pointer-events-none absolute left-1/2 top-1/2 -ml-[210px] -mt-[210px] h-[420px] w-[420px] rounded-full border-2 border-brand/30" />
      )}

      <motion.div
        style={{ ...motion3d, transformStyle: 'preserve-3d' }}
        className="absolute inset-0"
      >
        <motion.div
          style={reduce ? undefined : { y: phoneY, z: 30 }}
          className="absolute left-1/2 top-8 -ml-[120px] sm:top-6 sm:-ml-[126px]"
        >
          <motion.div style={reduce ? undefined : { rotate: phoneRotate }}>
            <Float3D y={8} rotate={1.2} duration={8}>
              <div className="neon-teal dk w-[240px] rounded-[2.6rem] border border-white/15 bg-[#0c1524] p-[7px] shadow-[0_48px_90px_-32px_rgba(0,0,0,0.85)] sm:w-[252px]">
                <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-b from-[#0a1424] to-[#0d1a2e]">
                  {/* status bar */}
                  <div className="flex items-center justify-between px-5 pb-1 pt-3">
                    <span className="text-[10px] font-semibold text-white/70">9:41</span>
                    <div className="h-5 w-20 rounded-full bg-black/60" />
                    <span className="flex items-center gap-1 text-white/60">
                      <Signal className="h-3 w-3" />
                      <Wifi className="h-3 w-3" />
                    </span>
                  </div>
                  {/* url bar */}
                  <div className="glass-chip mx-4 mt-2 flex items-center gap-1.5 rounded-full px-3 py-1.5">
                    <Lock className="h-3 w-3 text-brand" />
                    <span className="truncate text-[10px] font-medium text-white/60">
                      qrsafe.in/id/QR-7F3K
                    </span>
                  </div>

                  {/* mini public profile */}
                  <div className="px-4 pb-5 pt-4">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand/30 to-violet/30 text-[13px] font-bold text-brand ring-1 ring-white/15">
                          SI
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {data?.available ? 'Sample Identity' : 'Your Identity'}
                          </p>
                          <span className="glass-chip mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium text-brand">
                            Bag
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center gap-2 rounded-lg bg-white/[0.05] px-2.5 py-2 text-[11px] text-white/60">
                          <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                          Owner contact hidden - message securely
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-white/[0.05] px-2.5 py-2 text-[11px] text-white/60">
                          <MapPin className="h-3.5 w-3.5 text-brand" />
                          Meeting point chosen by owner
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <span className="flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-gradient-to-r from-brand to-cyan px-1 text-[10px] font-semibold text-[#04121a]">
                          Report found
                        </span>
                        <span className="glass-chip flex h-9 items-center justify-center whitespace-nowrap rounded-lg text-[10px] font-semibold text-white/80">
                          Message owner
                        </span>
                      </div>
                    </div>

                    {/* Emergency identity - inline chip inside the screen */}
                    <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-coral/15 text-coral">
                        <BellRing className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-white">
                          Emergency Identity
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/50">
                          <MessageCircle className="h-3 w-3" />
                          Tap for guardians
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-white/45">
                      <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-brand" />
                      Owner notified of this view
                    </div>
                  </div>
                </div>
              </div>
            </Float3D>
          </motion.div>
        </motion.div>

        {/* QR identity tag - REAL scannable QR on printed-paper card with
            company details (like the physical insert shipped with every tag).
            MOBILE (owner-reported "QR cut in half" + overlap bug): the absolute
            card used to collide with the phone screen and the floating chips.
            It is now a natural-flow block UNDER the phone (never overlapping);
            desktop keeps the floating 3D collage. */}
        <motion.div
          style={reduce ? undefined : { y: tagY, rotate: tagRotate, z: 70 }}
          className="absolute -left-2 top-56 hidden sm:left-2 sm:top-44 sm:block"
        >
          <Float3D y={6} rotate={1.2} duration={7}>
            <div className="fx-border-glow w-[150px] rounded-2xl p-px shadow-[0_24px_48px_-20px_rgba(0,0,0,0.75)]">
              <div className="dk rounded-[15px] bg-[#0a1424] p-3">
                <div className="qr-paper relative overflow-hidden rounded-xl p-2">
                  <RealQrImage png={qrImage} className="aspect-square w-full" />
                  {!reduce && (
                    <div className="scan-beam absolute left-0 top-0 h-7 w-full bg-brand/40" />
                  )}
                </div>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <BrandMark className="h-4 w-4 text-brand" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                    QRSafe
                  </span>
                </div>
                {liveQr?.mode === 'company' ? (
                  <div className="mt-1 space-y-0.5 border-t border-white/10 pt-1.5 text-[8.5px] leading-tight text-white/60">
                    <p className="font-semibold text-white/85">Scan to connect with QRSafe</p>
                    <p>{liveQr.company?.site} · {liveQr.company?.email}</p>
                    <p className="text-white/40">{liveQr.company?.madeIn} · Real scannable QR</p>
                  </div>
                ) : (
                  <p className="mt-0.5 text-[10px] leading-snug text-white/50">
                    Scan to help return this item
                  </p>
                )}
              </div>
            </div>
          </Float3D>
        </motion.div>
      </motion.div>

      {/* Soft realistic shadow under the phone */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -ml-28 h-9 w-56 rounded-[50%] bg-black/60 blur-2xl" />
      </div>

      {/* Mobile: the tag flows UNDER the phone (outside the fixed-height scene
          box) - full-size QR, zero overlap with the device or the chips. */}
      <div className="relative mt-6 sm:hidden">
        <div className="fx-border-glow mx-auto w-[170px] rounded-2xl p-px shadow-[0_24px_48px_-20px_rgba(0,0,0,0.75)]">
          <div className="dk rounded-[15px] bg-[#0a1424] p-3">
            <div className="qr-paper relative overflow-hidden rounded-xl p-2">
              <RealQrImage png={qrImage} className="aspect-square w-full" />
              {!reduce && (
                <div className="scan-beam absolute left-0 top-0 h-7 w-full bg-brand/40" />
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <BrandMark className="h-4 w-4 text-brand" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                QRSafe
              </span>
            </div>
            {liveQr?.mode === 'company' ? (
              <div className="mt-1 space-y-0.5 border-t border-white/10 pt-1.5 text-[8.5px] leading-tight text-white/60">
                <p className="font-semibold text-white/85">Scan to connect with QRSafe</p>
                <p>{liveQr.company?.site} · {liveQr.company?.email}</p>
                <p className="text-white/40">{liveQr.company?.madeIn} · Real scannable QR</p>
              </div>
            ) : (
              <p className="mt-0.5 text-[10px] leading-snug text-white/50">
                Scan to help return this item
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
