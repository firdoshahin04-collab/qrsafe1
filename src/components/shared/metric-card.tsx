'use client'

import { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Skeleton } from '@/components/ui/skeleton'
import { Tilt3D } from '@/components/shared/reveal'
import { cn } from '@/lib/utils'

export function MetricCard({
  label,
  value,
  icon,
  tone = 'default',
  hint,
  loading,
  onClick,
}: {
  label: string
  value: ReactNode
  icon?: ReactNode
  tone?: 'default' | 'brand' | 'warn' | 'danger' | 'good'
  hint?: string
  loading?: boolean
  onClick?: () => void
}) {
  const reduce = useReducedMotion()
  const toneMap: Record<string, string> = {
    default: 'bg-secondary text-foreground',
    brand: 'bg-accent text-accent-foreground',
    warn: 'bg-orange-50 text-orange-700',
    danger: 'bg-red-50 text-red-600',
    good: 'bg-emerald-50 text-emerald-700',
  }

  const card = (
    <Tilt3D max={6} className="h-full">
      <div
        onClick={onClick}
        className={cn(
          'group relative h-full overflow-hidden rounded-xl border border-line bg-card p-4 shadow-sm card-lift',
          onClick && 'cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/60',
        )}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={(e) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            onClick()
          }
        }}
      >
        {/* Neon sheen that sweeps across on hover */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-brand/8 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
          {icon ? (
            <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110', toneMap[tone])}>
              {icon}
            </span>
          ) : null}
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-8 w-16" />
        ) : (
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
        )}
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </Tilt3D>
  )

  if (reduce) return <div className="h-full">{card}</div>

  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: 22, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-48px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: 'transform, opacity' }}
    >
      {card}
    </motion.div>
  )
}
