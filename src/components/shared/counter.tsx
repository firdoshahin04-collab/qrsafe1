'use client'

import { useEffect, useRef } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { EASE_OUT } from '@/components/shared/reveal'

/**
 * Counts up from 0 to `to` the first time it scrolls into view.
 * Renders an integer formatted with toLocaleString('en-IN'); under reduced
 * motion the final value appears immediately with no animation.
 *
 * Implemented with a MotionValue (rendered as the child of motion.span) so
 * the number updates without per-frame React state updates.
 */
export function CountUp({
  to,
  suffix = '',
  duration = 1.6,
  className,
}: {
  to: number
  suffix?: string
  duration?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-72px' })
  const value = useMotionValue(0)
  const text = useTransform(value, (v) => `${Math.round(v).toLocaleString('en-IN')}${suffix}`)

  useEffect(() => {
    if (!inView) return
    if (reduce) {
      value.set(to)
      return
    }
    const controls = animate(value, to, { duration, ease: EASE_OUT })
    return () => controls.stop()
  }, [inView, reduce, to, duration, value])

  return (
    <span ref={ref} className={className}>
      <motion.span>{text}</motion.span>
    </span>
  )
}
