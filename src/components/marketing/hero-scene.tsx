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
import { useApi } from '@/lib/use-api'
import { BrandMark } from '@/components/shared/brand-mark'
import { QrPattern } from '@/components/shared/qr-pattern'

interface DemoQr {
  available?: boolean
  png?: string
  token?: string
  scanUrl?: string
}

const PARTICLES = [
  { className: 'left-[6%] top-[16%] h-3 w-3 bg-brand/35 float-slow', blur: 'blur-[2px]' },
  { className: 'right-[8%] top-[8%] h-2 w-2 bg-cyan/45 float-slower', blur: 'blur-[1px]' },
  { className: 'left-[14%] bottom-[22%] h-2.5 w-2.5 bg-cyan/30 float-slower', blur: 'blur-[2px]' },
  { className: 'right-[16%] bottom-[30%] h-3.5 w-3.5 bg-brand/25 float-slow', blur: 'blur-[3px]' },
  { className: 'left-[42%] top-[4%] h-2 w-2 bg-brand/30 float-slow', blur: 'blur-[1px]' },
  { className: 'right-[38%] bottom-[6%] h-2.5 w-2.5 bg-cyan/35 float-slower', blur: 'blur-[2px]' },
]

/**
 * Signature homepage visual: CSS-3D scene with a floating phone showing a
 * real public-profile preview, a genuine QR identity tag (fetched live),
 * an emergency card and ambient depth. Mouse + scroll parallax, fully
 * static when prefers-reduced-motion is set.
 */
export default function HeroScene() {
  const reduce = useReducedMotion()
  const sceneRef = useRef<HTMLDivElement>(null)
  const { data } = useApi<DemoQr>('/api/public/demo-qr')

  // Mouse parallax -> springy rotation of the whole scene + lateral drift
  // of individual layers so depth is genuinely felt while tilting.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), {
    stiffness: 110,
    damping: 18,
  })
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), {
    stiffness: 110,
    damping: 18,
  })
  const driftX = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), {
    stiffness: 90,
    damping: 20,
  })
  const driftY = useSpring(useTransform(my, [-0.5, 0.5], [-9, 9]), {
    stiffness: 90,
    damping: 20,
  })
  const tagX = useSpring(useTransform(mx, [-0.5, 0.5], [18, -18]), {
    stiffness: 80,
    damping: 20,
  })
  const emerX = useSpring(useTransform(mx, [-0.5, 0.5], [-12, 12]), {
    stiffness: 80,
    damping: 20,
  })
  // Cinematic entrance: the whole scene rises out of a tilted plane.
  const enter = {
    initial: reduce ? (false as const) : ({ opacity: 0, rotateX: 16, scale: 0.92, y: 44 } as const),
    animate: { opacity: 1, rotateX: 0, scale: 1, y: 0 },
    transition: { duration: 0.95, delay: reduce ? 0 : 0.15, ease: [0.22, 1, 0.36, 1] as const },
  }

  // Scroll parallax -> layers drift at different speeds.
  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ['start end', 'end start'],
  })
  const phoneY = useTransform(scrollYProgress, [0, 1], [26, -34])
  const tagY = useTransform(scrollYProgress, [0, 1], [58, -66])
  const tagRotate = useTransform(scrollYProgress, [0, 1], [-4, 3])
  const emerY = useTransform(scrollYProgress, [0, 1], [72, -80])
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

  const qrImage = data?.available && data.png ? data.png : null

  return (
    <div
      ref={sceneRef}
      className="scene-deep relative mx-auto h-[520px] w-full max-w-[540px] select-none sm:h-[560px]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="false"
    >
      {/* Ambient rings behind the phone */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -ml-[210px] -mt-[210px] h-[420px] w-[420px] rounded-full border border-brand/15" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -ml-[265px] -mt-[265px] h-[530px] w-[530px] rounded-full border border-white/12" />
      {!reduce && (
        <div className="ping-ring pointer-events-none absolute left-1/2 top-1/2 -ml-[210px] -mt-[210px] h-[420px] w-[420px] rounded-full border-2 border-brand/30" />
      )}

      {/* Entrance plane -> mouse-tilt plane -> depth layers */}
      <motion.div
        {...enter}
        style={{ transformStyle: 'preserve-3d' }}
        className="absolute inset-0"
      >
      <motion.div
        style={{ ...motion3d, transformStyle: 'preserve-3d' }}
        className="absolute inset-0"
      >
        {/* Ambient particles */}
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={`pointer-events-none absolute rounded-full ${p.className} ${p.blur}`}
          />
        ))}

        {/* 3D orbit rings circling the phone (Saturn-style, lie flat) */}
        {!reduce && (
          <>
            <div className="pointer-events-none absolute left-1/2 top-[42%]" style={{ transform: 'translateZ(12px)' }}>
              <div className="orbit-3d relative -ml-[150px] -mt-[150px] h-[300px] w-[300px] rounded-full border border-brand/30">
                <span className="absolute left-1/2 top-0 -ml-[5px] -mt-[5px] size-2.5 rounded-full bg-brand shadow-[0_0_14px_2px_rgba(18,184,166,0.65)]" />
                <span className="absolute right-[8%] top-[30%] size-1.5 rounded-full bg-cyan/80" />
              </div>
            </div>
            <div className="pointer-events-none absolute left-1/2 top-[46%]" style={{ transform: 'translateZ(4px)' }}>
              <div className="orbit-3d orbit-3d-rev relative -ml-[190px] -mt-[190px] h-[380px] w-[380px] rounded-full border border-dashed border-violet/25">
                <span className="absolute left-[12%] top-[18%] size-1.5 rounded-full bg-violet/70" />
              </div>
            </div>
          </>
        )}

        {/* Smartphone */}
        <motion.div
          style={reduce ? undefined : { y: phoneY, x: driftX, z: 30 }}
          className="absolute left-1/2 top-8 -ml-[120px] sm:top-6 sm:-ml-[126px]"
        >
          <motion.div style={reduce ? undefined : { rotate: phoneRotate }}>
            <div className="w-[240px] rounded-[2.6rem] border border-line bg-gradient-to-b from-white to-secondary p-[7px] shadow-[0_48px_90px_-32px_rgba(0,0,0,0.75)] sm:w-[252px]">
              <div className="relative overflow-hidden rounded-[2.25rem] bg-white">
                {/* status bar */}
                <div className="flex items-center justify-between px-5 pb-1 pt-3">
                  <span className="text-[10px] font-semibold text-ink">9:41</span>
                  <div className="h-5 w-20 rounded-full bg-ink" />
                  <span className="flex items-center gap-1 text-ink">
                    <Signal className="h-3 w-3" />
                    <Wifi className="h-3 w-3" />
                  </span>
                </div>
                {/* url bar */}
                <div className="mx-4 mt-2 flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5">
                  <Lock className="h-3 w-3 text-good" />
                  <span className="truncate text-[10px] font-medium text-ink-soft">
                    qrsafe.in/id/QR-7F3K
                  </span>
                </div>

                {/* mini public profile */}
                <div className="px-4 pb-6 pt-4">
                  <div className="rounded-2xl border border-line bg-background p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-sm font-bold text-brand-strong">
                        SI
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {data?.available ? 'Sample Identity' : 'Your Identity'}
                        </p>
                        <span className="mt-0.5 inline-flex rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
                          Bag
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-[11px] text-ink-soft">
                        <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                        Owner contact hidden - message securely
                      </div>
                      <div className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-[11px] text-ink-soft">
                        <MapPin className="h-3.5 w-3.5 text-brand" />
                        Meeting point chosen by owner
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <span className="flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-brand px-1 text-[10px] font-semibold text-white">
                        Report found
                      </span>
                      <span className="flex h-9 items-center justify-center rounded-lg border border-line bg-white text-[11px] font-semibold text-ink">
                        Message owner
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-ink-soft">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-good" />
                    Owner notified of this view
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* QR identity tag - real, fetched QR */}
        <motion.div
          style={reduce ? undefined : { y: tagY, x: tagX, rotate: tagRotate, z: 70 }}
          className="absolute -left-2 top-40 sm:left-2 sm:top-44"
        >
          <div className="w-[142px] rounded-2xl border border-line bg-white p-3 shadow-[0_32px_64px_-24px_rgba(0,0,0,0.75)]">
            <div className="relative overflow-hidden rounded-xl border border-line/70">
              {qrImage ? (
                <img
                  src={qrImage}
                  alt="Sample QRSafe QR code"
                  className="block h-auto w-full"
                />
              ) : (
                <QrPattern
                  seed="qrsafe-demo"
                  className="block aspect-square w-full"
                  label="Sample QRSafe QR code placeholder"
                />
              )}
              {!reduce && (
                <div className="scan-beam absolute left-0 top-0 h-7 w-full bg-gradient-to-b from-transparent via-brand/40 to-transparent" />
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <BrandMark className="h-4 w-4 text-brand" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
                QRSafe
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-ink-soft">
              Scan to help return this item
            </p>
          </div>
        </motion.div>

        {/* Emergency identity card */}
        <motion.div
          style={reduce ? undefined : { y: emerY, x: emerX, z: 55 }}
          className="absolute bottom-14 right-0 sm:bottom-16 sm:right-2"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-night px-4 py-3 shadow-[0_24px_48px_-20px_rgba(13,20,33,0.55)]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-danger-soft/15 text-danger-soft">
              <BellRing className="size-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Emergency Identity</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/55">
                <MessageCircle className="h-3 w-3" />
                Tap for guardians
              </p>
            </div>
          </div>
        </motion.div>

        {/* Floating 3D badge - gentle sway, closest to the viewer */}
        {!reduce && (
          <div
            className="absolute -bottom-2 left-6 sm:left-10"
            style={{ transform: 'translateZ(96px)' }}
          >
            <div className="sway-3d flex items-center gap-2 rounded-2xl border border-brand/40 bg-[rgba(10,15,26,0.72)] px-3.5 py-2.5 shadow-[0_18px_40px_-14px_rgba(18,184,166,0.55)] backdrop-blur-md backdrop-saturate-150">
              <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-cyan text-white">
                <ShieldCheck className="size-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold text-white">Scan me</p>
                <p className="text-[10px] leading-tight text-white/55">try the tilt - move your mouse</p>
              </div>
            </div>
          </div>
        )}
      </motion.div>
      </motion.div>

      {/* Soft realistic shadow under the phone */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -ml-28 h-9 w-56 rounded-[50%] bg-black/50 blur-2xl" />
    </div>
  )
}
