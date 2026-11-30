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
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })}
      initial={false}
      animate={visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.8 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className="glass-strong fixed bottom-[5.75rem] right-4 z-50 flex size-11 items-center justify-center rounded-full text-white neon-teal transition-colors hover:text-brand sm:right-6 lg:bottom-6"
    >
      <ArrowUp className="size-4.5" />
    </motion.button>
  )
}

/* ------------------------------------------------------------------ */
/* WordReveal — heading animates word by word as it scrolls in.       */
/* ------------------------------------------------------------------ */
export function WordReveal({
  text,
  className,
  delay = 0,
  stagger = 0.045,
}: {
  text: string
  className?: string
  delay?: number
  stagger?: number
}) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  if (reduce) return <span className={className}>{text}</span>
  return (
    <motion.span
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-64px' }}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block will-change-transform"
            variants={{
              hidden: { opacity: 0, y: '0.85em', rotate: 3 },
              show: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.55, ease: EASE_OUT } },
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
  from = 0.88,
}: {
  children: ReactNode
  className?: string
  from?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  })
  const scale = useTransform(scrollYProgress, [0, 1], [from, 1])
  const y = useTransform(scrollYProgress, [0, 1], [46, 0])
  const opacity = useTransform(scrollYProgress, [0, 0.45], [0.25, 1])
  const springScale = useSpring(scale, { stiffness: 110, damping: 24, mass: 0.5 })
  const springY = useSpring(y, { stiffness: 110, damping: 24, mass: 0.5 })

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
      viewport={{ once: true, margin: '-72px' }}
      transition={{ duration: 0.9, ease: EASE_OUT }}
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
      initial={reduce ? false : { opacity: 0, x: from === 'left' ? -56 : 56 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-64px' }}
      transition={{ duration: 0.75, delay: reduce ? 0 : delay, ease: EASE_OUT }}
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
  gap = 0.07,
}: {
  children: ReactNode
  className?: string
  gap?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-64px' }}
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
  y = 26,
}: {
  children: ReactNode
  className?: string
  y?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={{
        hidden: reduce ? {} : { opacity: 0, y, scale: 0.97 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.6, ease: EASE_OUT },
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
  const x = useSpring(raw, { stiffness: 90, damping: 26, mass: 0.5 })

  return (
    <div ref={ref} className={cn(!isPositioned(className) && 'relative', className)}>
      <motion.div style={reduce ? undefined : { x }}>{children}</motion.div>
    </div>
  )
}
