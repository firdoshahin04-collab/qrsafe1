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
  const glowMap: Record<string, string> = {
    default: 'group-hover:shadow-[0_0_30px_-8px_rgba(20,217,194,0.3)]',
    brand: 'group-hover:shadow-[0_0_34px_-8px_rgba(20,217,194,0.45)]',
    warn: 'group-hover:shadow-[0_0_34px_-8px_rgba(245,166,35,0.4)]',
    danger: 'group-hover:shadow-[0_0_34px_-8px_rgba(230,91,101,0.4)]',
    good: 'group-hover:shadow-[0_0_34px_-8px_rgba(31,174,130,0.4)]',
  }

  const card = (
    <Tilt3D max={8} className="h-full">
      <div
        onClick={onClick}
        className={cn(
          'group relative h-full overflow-hidden rounded-xl border border-line bg-card p-4 shadow-sm card-lift',
          'hover:border-brand/40 hover:shadow-[0_0_30px_-8px_rgba(20,217,194,0.35),0_24px_50px_-26px_rgba(0,0,0,0.45)]',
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
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-brand/10 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
        {/* Corner glow orb that ignites on hover */}
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-brand/10 blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100',
            glowMap[tone],
          )}
        />
        <div className="relative flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
          {icon ? (
            <span
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-500 group-hover:scale-110 group-hover:rotate-[8deg]',
                toneMap[tone],
              )}
            >
              {icon}
            </span>
          ) : null}
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-8 w-16" />
        ) : (
          <motion.p
            className="relative mt-1.5 text-2xl font-semibold tabular-nums"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            {value}
          </motion.p>
        )}
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        {/* Bottom hairline that lights up on hover */}
        <span
          aria-hidden
          className="absolute inset-x-4 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-brand via-cyan to-violet transition-transform duration-500 group-hover:scale-x-100"
        />
      </div>
    </Tilt3D>
  )

  if (reduce) return <div className="h-full">{card}</div>

  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: 26, rotateX: 14, scale: 0.94, filter: 'blur(4px)' }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-48px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 1000, willChange: 'transform, opacity' }}
    >
      {card}
    </motion.div>
  )
}
