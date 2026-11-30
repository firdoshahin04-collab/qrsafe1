'use client'

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]

/**
 * Scroll-into-view fade/slide reveal. Automatically disables the transform
 * when the user prefers reduced motion (content simply appears).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-72px' }}
      transition={{ duration: 0.6, delay: reduce ? 0 : delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Cinematic 3D scroll reveal: the block rises out of a tilted plane with
 * depth blur and a slight scale-up, like a card being dealt onto a table.
 */
export function Reveal3D({
  children,
  className,
  delay = 0,
  amount = 26, // starting rotateX in degrees
  lift = 60, // starting translateY in px
}: {
  children: ReactNode
  className?: string
  delay?: number
  amount?: number
  lift?: number
}) {
  const reduce = useReducedMotion()
  return (
    <div className={className} style={{ perspective: 1400 }}>
      <motion.div
        initial={reduce ? false : { opacity: 0, rotateX: amount, y: lift, scale: 0.94, filter: 'blur(6px)' }}
        whileInView={{ opacity: 1, rotateX: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.85, delay: reduce ? 0 : delay, ease: EASE_OUT }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity, filter' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/**
 * Mouse-driven 3D tilt with a moving glare highlight. Perfect for product
 * cards and feature tiles. Springs back to flat on pointer leave.
 * `lift` raises the card towards the viewer (translateZ) while tilting.
 */
export function Tilt3D({
  children,
  className,
  max = 9,
  glare = true,
  lift = 0,
}: {
  children: ReactNode
  className?: string
  max?: number
  glare?: boolean
  lift?: number
}) {
  const reduce = useReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const gz = useMotionValue(0)
  const gx = useMotionValue(50)
  const gy = useMotionValue(50)
  const glareOpacity = useMotionValue(0)
  const spring = { stiffness: 260, damping: 22, mass: 0.6 }
  const srx = useSpring(rx, spring)
  const sry = useSpring(ry, spring)
  const sgz = useSpring(gz, spring)
  const glareBg = useMotionTemplate`radial-gradient(28rem 28rem at ${gx}% ${gy}%, rgba(255,255,255,0.4), transparent 55%)`

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    ry.set((px - 0.5) * 2 * max)
    rx.set(-(py - 0.5) * 2 * max)
    if (lift) gz.set(lift)
    gx.set(px * 100)
    gy.set(py * 100)
    glareOpacity.set(0.55)
  }
  const onLeave = () => {
    rx.set(0)
    ry.set(0)
    gz.set(0)
    glareOpacity.set(0)
  }

  if (reduce) return <div className={className}>{children}</div>

  return (
    <div className={className} style={{ perspective: 1100 }}>
      <motion.div
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{
          rotateX: srx,
          rotateY: sry,
          z: lift ? sgz : 0,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
        className="relative h-full rounded-[inherit]"
      >
        {children}
        {glare && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={{ background: glareBg, opacity: glareOpacity }}
          />
        )}
      </motion.div>
    </div>
  )
}

/**
 * Depth layer: pushes its content towards the viewer inside a Tilt3D /
 * Reveal3D parent so tilts reveal real parallax between layers.
 */
export function Z({
  children,
  depth = 30,
  className,
}: {
  children: ReactNode
  depth?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <div className={className} style={{ transform: `translateZ(${depth}px)`, transformStyle: 'preserve-3d' }}>
      {children}
    </div>
  )
}

/**
 * 3D flip card: flips to reveal the back face on hover / focus.
 * Keyboard accessible - back becomes visible on focus-within too.
 */
export function Flip3D({
  front,
  back,
  className,
  height = 'h-56',
}: {
  front: ReactNode
  back: ReactNode
  className?: string
  height?: string
}) {
  const reduce = useReducedMotion()
  const [flipped, setFlipped] = useState(false)

  if (reduce) {
    return (
      <div className={cn('relative', height, className)}>
        {front}
      </div>
    )
  }

  return (
    <div
      className={cn('group relative select-none', height, className)}
      style={{ perspective: 1200 }}
      tabIndex={0}
      role="group"
      aria-label="Flip for details"
      onPointerEnter={() => setFlipped(true)}
      onPointerLeave={() => setFlipped(false)}
      onFocus={() => setFlipped(true)}
      onBlur={() => setFlipped(false)}
      onClick={() => setFlipped((f) => !f)}
    >
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
      >
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
          {front}
        </div>
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          {back}
        </div>
      </motion.div>
    </div>
  )
}

/**
 * Scroll-linked 3D rotation for large panels: a gentle rotateX settle as
 * the block scrolls through the viewport (coverflow / billboard feel).
 */
export function Scroll3DRotate({
  children,
  className,
  from = 10,
  maxRotate = 7,
}: {
  children: ReactNode
  className?: string
  from?: number
  maxRotate?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  })
  const rotateX = useSpring(useTransform(scrollYProgress, [0, 1], [from, 0]), {
    stiffness: 120,
    damping: 22,
  })
  const opacity = useTransform(scrollYProgress, [0, 0.35], [0.35, 1])

  return (
    <div ref={ref} className={cn('scene-mid', className)}>
      <motion.div
        style={
          reduce
            ? undefined
            : {
                rotateX,
                opacity,
                transformStyle: 'preserve-3d',
                willChange: 'transform, opacity',
              }
        }
      >
        {children}
      </motion.div>
    </div>
  )
}

/**
 * Scroll-linked parallax drift. Negative speed moves against the scroll,
 * positive moves with it. Uses springs for a buttery feel.
 */
export function Parallax({
  children,
  className,
  speed = 40,
}: {
  children: ReactNode
  className?: string
  speed?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const raw = useTransform(scrollYProgress, [0, 1], [speed, -speed])
  const y = useSpring(raw, { stiffness: 90, damping: 26, mass: 0.5 })

  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { y }}>{children}</motion.div>
    </div>
  )
}

/**
 * Reusable decorative aurora blobs for section backgrounds. Purely
 * presentational, aria-hidden, and static under reduced motion.
 */
export function AuroraBlobs({ variant = 'teal' }: { variant?: 'teal' | 'violet' | 'coral' }) {
  const reduce = useReducedMotion()
  const palettes = {
    teal: ['bg-brand/15', 'bg-cyan/15', 'bg-mint/60'],
    violet: ['bg-violet/15', 'bg-cyan/15', 'bg-coral/10'],
    coral: ['bg-coral/12', 'bg-gold/15', 'bg-brand/12'],
  } as const
  const [a, b, c] = palettes[variant]

  if (reduce) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden max-sm:hidden" aria-hidden="true">
        <div className={`absolute -left-24 top-4 h-72 w-72 rounded-full blur-3xl ${a}`} />
        <div className={`absolute -right-20 bottom-10 h-80 w-80 rounded-full blur-3xl ${b}`} />
      </div>
    )
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden max-sm:hidden" aria-hidden="true">
      <motion.div
        className={`absolute -left-24 top-4 h-72 w-72 rounded-full blur-3xl ${a}`}
        animate={{ x: [0, 34, -12, 0], y: [0, -20, 10, 0], scale: [1, 1.14, 0.95, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className={`absolute -right-20 bottom-10 h-80 w-80 rounded-full blur-3xl ${b}`}
        animate={{ x: [0, -30, 16, 0], y: [0, 18, -14, 0], scale: [1, 0.92, 1.1, 1] }}
        transition={{ duration: 21, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
      />
      <motion.div
        className={`absolute left-1/3 top-1/2 h-56 w-56 rounded-full blur-3xl ${c}`}
        animate={{ x: [0, 22, -18, 0], y: [0, -14, 12, 0] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut', delay: 5 }}
      />
    </div>
  )
}
