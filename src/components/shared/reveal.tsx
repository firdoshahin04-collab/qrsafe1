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
      data-fxa-scope="off"
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.34, delay: reduce ? 0 : delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Cinematic 3D scroll reveal: the block rises out of a tilted plane with a
 * slight scale-up, like a card being dealt onto a table. NOTE: no blur
 * filters - animating filter on scroll forces expensive repaints and made
 * the page look smeared while scrolling.
 */
export function Reveal3D({
  children,
  className,
  delay = 0,
  amount = 18, // starting rotateX in degrees
  lift = 44, // starting translateY in px
}: {
  children: ReactNode
  className?: string
  delay?: number
  amount?: number
  lift?: number
}) {
  const reduce = useReducedMotion()
  return (
    <div className={className} style={{ perspective: 1400 }} data-fxa-scope="off">
      <motion.div
        initial={reduce ? false : { opacity: 0, rotateX: amount, y: lift, scale: 0.96 }}
        whileInView={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
        viewport={{ once: true, margin: '-48px' }}
        transition={{ duration: 0.42, delay: reduce ? 0 : delay, ease: EASE_OUT }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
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
  distance = 56,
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
    <div className={className} style={reduce ? undefined : { perspective: 1200 }} data-fxa-scope="off">
      <motion.div
        initial={reduce ? false : { opacity: 0, x, rotateY: direction === 'left' ? 10 : -10, scale: 0.97 }}
        whileInView={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.4, delay: reduce ? 0 : delay, ease: EASE_OUT }}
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
  from = 34,
}: {
  children: ReactNode
  className?: string
  delay?: number
  from?: number
}) {
  const reduce = useReducedMotion()
  return (
    <div className={className} style={{ perspective: 1400 }} data-fxa-scope="off">
      <motion.div
        initial={reduce ? false : { opacity: 0, rotateY: from, scale: 0.94 }}
        whileInView={{ opacity: 1, rotateY: 0, scale: 1 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.42, delay: reduce ? 0 : delay, ease: EASE_OUT }}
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
  step = 0.045,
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
      data-fxa-scope="off"
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, margin: '-36px' }}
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
  hidden: { opacity: 0, y: 22, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.32, ease: EASE_OUT },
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
    <motion.div className={className} data-fxa-scope="off" variants={staggerItemVariants} style={{ willChange: 'transform, opacity' }}>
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
  const spring = { stiffness: 300, damping: 26, mass: 0.5 }
  const srx = useSpring(rx, spring)
  const sry = useSpring(ry, spring)
  const glareBg = useMotionTemplate`radial-gradient(28rem 28rem at ${gx}% ${gy}%, rgba(255,255,255,0.4), transparent 55%)`

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    // Touch devices: dragging a finger is how users SCROLL - tilting cards
    // during the gesture distorted product cards into stretched rectangles.
    if (e.pointerType !== 'mouse') return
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
  const y = useSpring(raw, { stiffness: 460, damping: 42, mass: 0.28 })

  return (
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
      <motion.div style={reduce ? undefined : { y }}>{children}</motion.div>
    </div>
  )
}

/**
 * Reusable decorative aurora blobs for section backgrounds. Purely
 * presentational, aria-hidden, and static under reduced motion.
 * PERF: static gradients. Animating large blur-3xl circles forced huge
 * composited repaints every frame; the glow look is identical un-animated.
 */
export function AuroraBlobs({ variant = 'teal' }: { variant?: 'teal' | 'violet' | 'coral' }) {
  const palettes = {
    teal: ['bg-brand/15', 'bg-cyan/15', 'bg-mint/60'],
    violet: ['bg-violet/15', 'bg-cyan/15', 'bg-coral/10'],
    coral: ['bg-coral/12', 'bg-gold/15', 'bg-brand/12'],
  } as const
  const [a, b, c] = palettes[variant]

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden max-sm:hidden" aria-hidden="true">
      <div className={`absolute -left-24 top-4 h-72 w-72 rounded-full blur-3xl ${a}`} />
      <div className={`absolute -right-20 bottom-10 h-80 w-80 rounded-full blur-3xl ${b}`} />
      <div className={`absolute left-1/3 top-1/2 h-56 w-56 rounded-full blur-3xl ${c}`} />
    </div>
  )
}
