'use client'

/**
 * app-fx.tsx — shared 3D / glass FX scaffolding for the application views
 * (customer dashboard, admin console, scan experience).
 *
 * Everything is presentational only: no data fetching, no business logic.
 * Each component degrades to a static equivalent under reduced motion.
 */

import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { EASE_OUT } from './reveal'

/* ------------------------------------------------------------------ */
/* FxBackdrop — fixed deep-space aurora + drifting light orbs + grid +  */
/* twinkling stars painted behind an application shell. The orbs are    */
/* what the glass panels refract (liquid-glass read). Decorative only.  */
/* ------------------------------------------------------------------ */
export function FxBackdrop({ className }: { className?: string }) {
  const reduce = useReducedMotion()

  if (reduce) {
    return <div aria-hidden="true" className={cn('fx-cosmos pointer-events-none fixed inset-0 -z-10', className)} />
  }

  return (
    <div aria-hidden="true" className={cn('pointer-events-none fixed inset-0 -z-10 overflow-hidden', className)}>
      <div className="fx-cosmos absolute inset-0" />
      {/* Drifting aurora orbs: radial gradients + transform-only animation,
          so the glass surfaces above them pick up moving colour for near-zero
          GPU cost (no filter: blur anywhere). */}
      <span className="fx-orb fx-orb-a" />
      <span className="fx-orb fx-orb-b" />
      <span className="fx-orb fx-orb-c" />
      <div className="fx-grid absolute inset-0" />
      <div className="fx-stars absolute inset-0" />
      {/* Aurora blobs are STATIC gradients: animating huge blurred layers
          caused continuous GPU compositing (scroll jank on phones). */}
      <div className="absolute -left-32 top-[12%] h-96 w-96 rounded-full bg-[#14d9c2]/10 blur-3xl" />
      <div className="absolute -right-28 top-[48%] h-[26rem] w-[26rem] rounded-full bg-[#7c5cff]/10 blur-3xl" />
      <div className="absolute left-[38%] top-[78%] h-80 w-80 rounded-full bg-[#45cbe8]/8 blur-3xl" />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ScrollProgress — neon progress bar pinned to the very top of the    */
/* viewport, fills as the user scrolls the page.                       */
/* ------------------------------------------------------------------ */
export function ScrollProgress({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })

  if (reduce) return null

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        'fixed left-0 top-0 z-[60] h-[3px] w-full origin-left bg-gradient-to-r from-[#14d9c2] via-[#45cbe8] to-[#7c5cff]',
        'shadow-[0_0_14px_rgba(20,217,194,0.7)]',
        className,
      )}
      style={{ scaleX }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* PageTransition — animates a view's content in whenever `viewKey`    */
/* changes (sidebar navigation), with a 3D rise + settle.              */
/* ------------------------------------------------------------------ */
export function PageTransition({
  viewKey,
  children,
  className,
}: {
  viewKey: string
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()

  if (reduce) {
    return (
      <div className={className}>
        <div key={viewKey}>{children}</div>
      </div>
    )
  }

  return (
    <div className={className} style={{ perspective: 1600 }}>
      <motion.div
        key={viewKey}
        initial={{ opacity: 0, y: 22, rotateX: 3, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: EASE_OUT }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* FloatingOrbs — small glowing dots that drift in a container corner. */
/* Decorative garnish for panels and hero strips inside the app.       */
/* ------------------------------------------------------------------ */
export function FloatingOrbs({ count = 5, className }: { count?: number; className?: string }) {
  const reduce = useReducedMotion()

  if (reduce) return null

  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.span
          key={i}
          className={cn(
            'absolute h-1.5 w-1.5 rounded-full',
            i % 3 === 0 ? 'bg-[#14d9c2]/60' : i % 3 === 1 ? 'bg-[#7c5cff]/50' : 'bg-[#45cbe8]/50',
          )}
          style={{
            left: `${12 + ((i * 23) % 76)}%`,
            top: `${18 + ((i * 37) % 64)}%`,
            boxShadow: '0 0 10px rgba(20,217,194,0.5)',
          }}
          animate={{
            y: [0, -14 - (i % 3) * 6, 0],
            x: [0, (i % 2 === 0 ? 1 : -1) * (8 + (i % 3) * 4), 0],
            opacity: [0.35, 0.9, 0.35],
          }}
          transition={{ duration: 6 + i * 1.7, repeat: Infinity, ease: 'easeInOut', delay: i * 0.8 }}
        />
      ))}
    </div>
  )
}
