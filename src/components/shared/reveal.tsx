'use client'

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** True when the caller already positioned the wrapper (absolute/fixed/etc). */
function isPositioned(className?: string) {
  return /\b(absolute|fixed|relative|sticky)\b/.test(className ?? '')
}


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
 * Directional scroll reveal — the block flies in from the left or the right
 * with a slight 3D rotation, like a card sliding out of the page edge.
 */
export function RevealSide({
  children,
  className,
  direction = 'left',
  delay = 0,
  distance = 72,
}: {
  children: ReactNode
  className?: string
  direction?: 'left' | 'right'
  delay?: number
  distance?: number
}) {
  const reduce = useReducedMotion()
  const x = direction === 'left' ? -distance : distance
  return (
    <div className={className} style={reduce ? undefined : { perspective: 1200 }}>
      <motion.div
        initial={reduce ? false : { opacity: 0, x, rotateY: direction === 'left' ? 14 : -14, scale: 0.96 }}
        whileInView={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
        viewport={{ once: true, margin: '-64px' }}
        transition={{ duration: 0.75, delay: reduce ? 0 : delay, ease: EASE_OUT }}
        style={reduce ? undefined : { transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/**
 * Flip3D — the block flips in around its Y axis like a glass card turning
 * over. Great for alternating feature rows and testimonial cards.
 */
export function Flip3D({
  children,
  className,
  delay = 0,
  from = 55,
}: {
  children: ReactNode
  className?: string
  delay?: number
  from?: number
}) {
  const reduce = useReducedMotion()
  return (
    <div className={className} style={{ perspective: 1400 }}>
      <motion.div
        initial={reduce ? false : { opacity: 0, rotateY: from, scale: 0.9, filter: 'blur(4px)' }}
        whileInView={{ opacity: 1, rotateY: 0, scale: 1, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-70px' }}
        transition={{ duration: 0.8, delay: reduce ? 0 : delay, ease: EASE_OUT }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/**
 * Stagger container + item — children cascade in one after another with a
 * springy rise. Wrap a list/grid in <Stagger> and each child (or
 * <StaggerItem>) animates with an automatic per-index delay.
 */
export function Stagger({
  children,
  className,
  step = 0.07,
  firstDelay = 0,
}: {
  children: ReactNode
  className?: string
  step?: number
  firstDelay?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, margin: '-56px' }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: reduce ? 0 : step, delayChildren: reduce ? 0 : firstDelay } },
      }}
    >
      {children}
    </motion.div>
  )
}

const staggerItemVariants = {
  hidden: { opacity: 0, y: 26, scale: 0.97, filter: 'blur(3px)' },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.55, ease: EASE_OUT },
  },
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div className={className} variants={staggerItemVariants} style={{ willChange: 'transform, opacity' }}>
      {children}
    </motion.div>
  )
}

/**
 * Mouse-driven 3D tilt with a moving glare highlight. Perfect for product
 * cards and feature tiles. Springs back to flat on pointer leave.
 */
export function Tilt3D({
  children,
  className,
  max = 9,
  glare = true,
}: {
  children: ReactNode
  className?: string
  max?: number
  glare?: boolean
}) {
  const reduce = useReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const gx = useMotionValue(50)
  const gy = useMotionValue(50)
  const glareOpacity = useMotionValue(0)
  const spring = { stiffness: 260, damping: 22, mass: 0.6 }
  const srx = useSpring(rx, spring)
  const sry = useSpring(ry, spring)
  const glareBg = useMotionTemplate`radial-gradient(28rem 28rem at ${gx}% ${gy}%, rgba(255,255,255,0.4), transparent 55%)`

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    ry.set((px - 0.5) * 2 * max)
    rx.set(-(py - 0.5) * 2 * max)
    gx.set(px * 100)
    gy.set(py * 100)
    glareOpacity.set(0.55)
  }
  const onLeave = () => {
    rx.set(0)
    ry.set(0)
    glareOpacity.set(0)
  }

  if (reduce) return <div className={className}>{children}</div>

  return (
    <div className={className} style={{ perspective: 1100 }}>
      <motion.div
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX: srx, rotateY: sry, transformStyle: 'preserve-3d', willChange: 'transform' }}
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
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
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
