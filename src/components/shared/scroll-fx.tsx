'use client'

import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { ArrowUp } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { EASE_OUT } from './reveal'

/** True when the caller already positioned the wrapper (absolute/fixed/etc). */
function isPositioned(className?: string) {
  return /\b(absolute|fixed|relative|sticky)\b/.test(className ?? '')
}


/* ------------------------------------------------------------------ */
/* Scroll progress bar — thin brand-gradient line pinned to the top.  */
/* ------------------------------------------------------------------ */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand via-violet to-coral"
      style={{ scaleX }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Back to top — appears after the visitor scrolls past the hero.     */
/* ------------------------------------------------------------------ */
export function BackToTop() {
  const [visible, setVisible] = useState(false)
  const { scrollY } = useScroll()
  const reduce = useReducedMotion()

  useMotionValueEvent(scrollY, 'change', (v) => setVisible(v > 700))

  return (
    <motion.button
      type="button"
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })}
      initial={false}
      animate={visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.8 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className={cn(
        // Sits ABOVE the QuickLauncher orb (same corner) instead of underneath it.
        // HIDDEN on phones: a second floating orb covering the product grid's
        // price column was worse than the convenience (flick-scroll + navbar
        // "Home" already take you to the top on mobile).
        'glass-strong fixed bottom-[10rem] right-4 z-50 hidden size-11 items-center justify-center rounded-full text-white neon-teal transition-colors hover:text-brand sm:right-6 lg:bottom-24 lg:flex',
        !visible && 'pointer-events-none',
      )}
    >
      <ArrowUp className="size-4.5" />
    </motion.button>
  )
}

/* ------------------------------------------------------------------ */
/* WordReveal — heading animates word by word as it scrolls in.        */
/* NOTE: gradient classes (text-aurora / text-gradient) MUST be passed */
/* via wordClassName so they land on the animated word spans themselves. */
/* Applying background-clip:text on the PARENT while the words are      */
/* composited child spans makes the glyphs paint invisible.            */
/* ------------------------------------------------------------------ */
export function WordReveal({
  text,
  className,
  wordClassName,
  delay = 0,
  stagger = 0.028,
}: {
  text: string
  className?: string
  /** Applied to every animated word span (use for gradient text). */
  wordClassName?: string
  delay?: number
  stagger?: number
}) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  if (reduce) return <span className={cn(className, wordClassName)}>{text}</span>
  return (
    <motion.span
      className={className}
      data-fxa-scope="off"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-32px' }}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className={cn('inline-block', wordClassName)}
            variants={{
              hidden: { opacity: 0, y: '0.85em', rotate: 2 },
              show: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.32, ease: EASE_OUT } },
            }}
          >
            {w}
            {i < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}

/* ------------------------------------------------------------------ */
/* ScrollScale — block grows from a smaller tilted state to full      */
/* size as it travels into view. Great for showcase panels.           */
/* ------------------------------------------------------------------ */
export function ScrollScale({
  children,
  className,
  from = 0.95,
}: {
  children: ReactNode
  className?: string
  from?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    // Finish early so fast scrolling never catches this block half-scaled.
    offset: ['start end', 'start 0.45'],
  })
  const scale = useTransform(scrollYProgress, [0, 1], [from, 1])
  const y = useTransform(scrollYProgress, [0, 1], [24, 0])
  const opacity = useTransform(scrollYProgress, [0, 0.25], [0.6, 1])
  // Ultra-snappy springs: fast scrollers must NEVER catch panels half-sized.
  const springScale = useSpring(scale, { stiffness: 780, damping: 48, mass: 0.22 })
  const springY = useSpring(y, { stiffness: 780, damping: 48, mass: 0.22 })

  return (
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
      <motion.div
        style={
          reduce
            ? undefined
            : { scale: springScale, y: springY, opacity, willChange: 'transform, opacity' }
        }
      >
        {children}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ClipReveal — media/frame wipes open from a centered inset.         */
/* ------------------------------------------------------------------ */
export function ClipReveal({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ clipPath: 'inset(16% 10% 16% 10% round 28px)', opacity: 0.4 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 28px)', opacity: 1 }}
      viewport={{ once: true, margin: '-48px' }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* SlideIn — horizontal scroll entrance from either side.             */
/* ------------------------------------------------------------------ */
export function SlideIn({
  children,
  className,
  from = 'left',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  from?: 'left' | 'right'
  delay?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      data-fxa-scope="off"
      initial={reduce ? false : { opacity: 0, x: from === 'left' ? -48 : 48 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-36px' }}
      transition={{ duration: 0.42, delay: reduce ? 0 : delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Stagger / StaggerItem — orchestrated list entrances on scroll.     */
/* ------------------------------------------------------------------ */
export function Stagger({
  children,
  className,
  gap = 0.045,
}: {
  children: ReactNode
  className?: string
  gap?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      data-fxa-scope="off"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-32px' }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: reduce ? 0 : gap } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  y = 22,
}: {
  children: ReactNode
  className?: string
  y?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      data-fxa-scope="off"
      variants={{
        hidden: reduce ? {} : { opacity: 0, y, scale: 0.98 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.34, ease: EASE_OUT },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* ParallaxX — subtle horizontal drift linked to scroll (decor).      */
/* ------------------------------------------------------------------ */
export function ParallaxX({
  children,
  className,
  speed = 30,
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
  const x = useSpring(raw, { stiffness: 420, damping: 40, mass: 0.28 })

  return (
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
      <motion.div style={reduce ? undefined : { x }}>{children}</motion.div>
    </div>
  )
}
