'use client'

/**
 * scroll-3d.tsx — the 3D + scroll-choreography toolkit.
 *
 * Everything here animates ONLY transform / opacity / filter (GPU friendly),
 * and every component renders a static fallback when the user prefers
 * reduced motion. Import from '@/components/shared/scroll-3d'.
 */

import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { EASE_OUT } from './reveal'

/** True when the caller already positioned the wrapper (absolute/fixed/etc). */
function isPositioned(className?: string) {
  return /\b(absolute|fixed|relative|sticky)\b/.test(className ?? '')
}


/* ------------------------------------------------------------------ */
/* ScrollRotate — block starts rotated and levels out while scrolling. */
/* ------------------------------------------------------------------ */
export function ScrollRotate({
  children,
  className,
  from = 8,
  origin = 'center',
}: {
  children: ReactNode
  className?: string
  from?: number
  origin?: string
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  })
  const rotate = useSpring(useTransform(scrollYProgress, [0, 1], [from, 0]), {
    // Ultra-snappy spring: fast scrollers must never catch blocks mid-rotation
    // (owner complaint: "animation fast kar - products stay small/tilted").
    stiffness: 760,
    damping: 46,
    mass: 0.22,
  })

  return (
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
      <motion.div
        style={reduce ? undefined : { rotate, transformOrigin: origin }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Float3D — gentle infinite bob + sway for chips, badges, decor.      */
/* ------------------------------------------------------------------ */
export function Float3D({
  children,
  className,
  y = 10,
  rotate = 1.6,
  duration = 6,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  y?: number
  rotate?: number
  duration?: number
  delay?: number
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -y, 0], rotate: [0, rotate, 0] }}
      transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
    >
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* PerspectiveGrid — a "3D wall" that starts tilted away from the      */
/* viewer and flattens into place as the section scrolls in.           */
/* ------------------------------------------------------------------ */
export function PerspectiveGrid({
  children,
  className,
  tilt = 10,
  from = 0.96,
}: {
  children: ReactNode
  className?: string
  tilt?: number
  from?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    // Completes as soon as the grid's TOP edge reaches 42% viewport height —
    // the entrance is fully finished before the cards are near centre, so
    // fast scrolling can never leave products half-sized (owner complaint).
    target: ref,
    offset: ['start end', 'start 0.42'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 780, damping: 48, mass: 0.22 })
  const rotateX = useTransform(p, [0, 1], [tilt, 0])
  const scale = useTransform(p, [0, 1], [from, 1])
  const y = useTransform(p, [0, 1], [26, 0])
  const opacity = useTransform(p, [0, 0.3], [0.6, 1])

  if (reduce) {
    return (
      <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
        {children}
      </div>
    )
  }
  return (
    <div
      ref={ref}
      className={cn(!isPositioned(className) && 'relative', className)}
      style={{ perspective: 1400 }}
      data-fxa-scope="off"
    >
      <motion.div style={{ rotateX, scale, y, opacity, transformStyle: 'preserve-3d' }}>
        {children}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Counter — number counts up with a spring feel once scrolled in.     */
/* ------------------------------------------------------------------ */
export function Counter({
  value,
  className,
  prefix = '',
  suffix = '',
  decimals = 0,
  duration = 1.8,
}: {
  value: number
  className?: string
  prefix?: string
  suffix?: string
  decimals?: number
  duration?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10% 0px -10% 0px' })
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!inView || reduce) return
    const controls = animate(0, value, {
      duration,
      ease: EASE_OUT,
      onUpdate: (v) => setN(v),
    })
    return () => controls.stop()
  }, [inView, value, reduce, duration])

  const display = reduce ? value : n
  const formatted = display.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Marquee3D — seamless infinite ticker, optionally tilted into 3D.    */
/* ------------------------------------------------------------------ */
export function Marquee3D({
  items,
  className,
  itemClassName,
  reverse = false,
  duration = 36,
  tilt = 0,
  ariaLabel,
}: {
  items: ReactNode[]
  className?: string
  itemClassName?: string
  reverse?: boolean
  duration?: number
  tilt?: number
  ariaLabel?: string
}) {
  const reduce = useReducedMotion()

  const renderRow = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <div key={i} className={itemClassName}>
          {item}
        </div>
      ))}
    </div>
  )

  if (reduce) {
    return (
      <div className={className} aria-label={ariaLabel}>
        {renderRow(false)}
      </div>
    )
  }

  return (
    <div className={className} style={{ perspective: tilt ? 1000 : undefined }} aria-label={ariaLabel}>
      <motion.div
        className="flex w-max"
        style={tilt ? { transform: `rotateX(${tilt}deg)`, transformStyle: 'preserve-3d' } : undefined}
        animate={{ x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }}
        transition={{ duration, repeat: Infinity, ease: 'linear' }}
      >
        {renderRow(false)}
        {renderRow(true)}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ScrollZoom — block zooms in toward full size as it reaches center.   */
/* No blur filter: scroll-linked filter animation forces repaints and   */
/* smeared the whole viewport on mid-range phones.                      */
/* ------------------------------------------------------------------ */
export function ScrollZoom({
  children,
  className,
  from = 0.97,
}: {
  children: ReactNode
  className?: string
  from?: number
  /** Deprecated no-op: scroll-linked blur was removed for performance. */
  blur?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    // Finishes early (top edge at 45% viewport) so fast scrolling never
    // catches this block zoomed-out / half-faded.
    target: ref,
    offset: ['start end', 'start 0.45'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 780, damping: 48, mass: 0.22 })
  const scale = useTransform(p, [0, 1], [from, 1])
  const opacity = useTransform(p, [0, 0.22], [0.6, 1])

  return (
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
      <motion.div style={reduce ? undefined : { scale, opacity }}>
        {children}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Orbit3D — center content wrapped by rotating 3D ellipse rings       */
/* with glowing satellite dots. Purely decorative.                     */
/* ------------------------------------------------------------------ */
const ORBIT_RINGS = [
  { tilt: 64, border: 'border-brand/30', dot: 'bg-brand', glow: 'rgba(18,184,166,0.75)' },
  { tilt: 56, border: 'border-violet/30', dot: 'bg-violet', glow: 'rgba(124,92,255,0.75)' },
  { tilt: 74, border: 'border-coral/30', dot: 'bg-coral', glow: 'rgba(255,122,89,0.75)' },
] as const

export function Orbit3D({
  children,
  className,
  size = 320,
  rings = 2,
  duration = 16,
}: {
  children?: ReactNode
  className?: string
  size?: number
  rings?: number
  duration?: number
}) {
  const reduce = useReducedMotion()
  const shown = ORBIT_RINGS.slice(0, Math.min(rings, ORBIT_RINGS.length))

  return (
    <div className={cn('relative', className)} style={{ width: size, height: size }} aria-hidden="true">
      {shown.map((ring, i) => {
        const ringBody = (
          <div
            className="absolute inset-0"
            style={{ transform: `rotateX(${ring.tilt}deg)`, transformStyle: 'preserve-3d' }}
          >
            <div className={cn('absolute inset-0 rounded-full border-2', ring.border)} />
            <div
              className={cn('absolute left-1/2 top-0 h-2.5 w-2.5 rounded-full', ring.dot)}
              style={{ transform: 'translate(-50%, -50%)', boxShadow: `0 0 14px ${ring.glow}` }}
            />
          </div>
        )
        if (reduce) {
          return <div key={i} className="absolute inset-0">{ringBody}</div>
        }
        return (
          <motion.div
            key={i}
            className="absolute inset-0"
            style={{ transformStyle: 'preserve-3d' }}
            animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
            transition={{ duration: duration + i * 5, repeat: Infinity, ease: 'linear' }}
          >
            {ringBody}
          </motion.div>
        )
      })}
      {children ? <div className="absolute inset-0 grid place-items-center">{children}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ScrollStack — sticky stacking cards: each card pins, the next one   */
/* slides over it while the pinned card folds away in 3D.              */
/* ------------------------------------------------------------------ */
function StackLayer({
  index,
  stickyOffset,
  cardClassName,
  reduce,
  children,
}: {
  index: number
  stickyOffset: number
  cardClassName?: string
  reduce: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const rawScale = useTransform(scrollYProgress, [0, 0.8], [1, 0.94])
  const scale = useSpring(rawScale, { stiffness: 700, damping: 46, mass: 0.22 })
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.45])
  const rotateX = useTransform(scrollYProgress, [0, 0.8], [0, 7])

  return (
    <div ref={ref} className="relative pb-20">
      <div className="sticky" style={{ top: stickyOffset + index * 18, zIndex: index + 1 }}>
        <motion.div
          className={cardClassName}
          style={
            reduce
              ? undefined
              : { scale, opacity, rotateX, transformOrigin: 'center top', transformStyle: 'preserve-3d' }
          }
        >
          {children}
        </motion.div>
      </div>
    </div>
  )
}

export function ScrollStack({
  cards,
  className,
  cardClassName,
  stickyOffset = 96,
}: {
  cards: ReactNode[]
  className?: string
  cardClassName?: string
  stickyOffset?: number
}) {
  const reduce = useReducedMotion()

  if (reduce) {
    return (
      <div className={cn('flex flex-col gap-6', className)}>
        {cards.map((card, i) => (
          <div key={i} className={cardClassName}>
            {card}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={className}>
      {cards.map((card, i) => (
        <StackLayer
          key={i}
          index={i}
          stickyOffset={stickyOffset}
          cardClassName={cardClassName}
          reduce={!!reduce}
        >
          {card}
        </StackLayer>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Ticker — slim professional text strip flowing between sections.     */
/* ------------------------------------------------------------------ */
export function Ticker({
  items,
  className,
}: {
  items: string[]
  className?: string
}) {
  const reduce = useReducedMotion()

  const renderRow = (hidden: boolean) => (
    <div className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <span key={i} className="flex items-center gap-10">
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-soft">
            {t}
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
        </span>
      ))}
    </div>
  )

  if (reduce) {
    return <div className={cn('overflow-hidden py-3.5', className)}>{renderRow(false)}</div>
  }

  return (
    <div className={cn('overflow-hidden py-3.5', className)}>
      <motion.div
        className="flex w-max"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
      >
        {renderRow(false)}
        {renderRow(true)}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* GlowDivider — hairline rule with a brand glow that sweeps across.   */
/* ------------------------------------------------------------------ */
export function GlowDivider({ className }: { className?: string }) {
  const reduce = useReducedMotion()

  if (reduce) {
    return <div className={cn('h-px w-full bg-line', className)} aria-hidden="true" />
  }

  return (
    <div className={cn('relative h-px w-full bg-line', className)} aria-hidden="true">
      <motion.div
        className="absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-brand to-transparent"
        initial={{ x: '-110%', opacity: 0 }}
        whileInView={{ x: '420%', opacity: [0, 1, 1, 0] }}
        viewport={{ once: true, margin: '-10%' }}
        transition={{ duration: 2.2, ease: 'easeInOut' }}
      />
    </div>
  )
}
