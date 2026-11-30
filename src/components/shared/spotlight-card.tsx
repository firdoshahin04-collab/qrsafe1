'use client'

import { useCallback, type ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * Dark-theme spotlight card: a teal/cyan glow follows the visitor's cursor
 * across the card (via --spot-x/--spot-y CSS vars + .spotlight-card).
 * Pair with `night-card` for the base surface. Static under reduced motion.
 */
export function SpotlightCard({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reduce) return
      const rect = e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.setProperty('--spot-x', `${((e.clientX - rect.left) / rect.width) * 100}%`)
      e.currentTarget.style.setProperty('--spot-y', `${((e.clientY - rect.top) / rect.height) * 100}%`)
      e.currentTarget.style.setProperty('--spot-o', '1')
    },
    [reduce],
  )

  const onLeave = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.style.setProperty('--spot-o', '0')
    },
    [],
  )

  return (
    <div
      onPointerMove={reduce ? undefined : onMove}
      onPointerLeave={reduce ? undefined : onLeave}
      className={cn('spotlight-card rounded-[inherit]', className)}
    >
      {children}
    </div>
  )
}
