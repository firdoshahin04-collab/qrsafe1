'use client'

import { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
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
  const toneMap: Record<string, string> = {
    default: 'bg-secondary text-foreground',
    brand: 'bg-accent text-accent-foreground',
    warn: 'bg-orange-50 text-orange-700',
    danger: 'bg-red-50 text-red-600',
    good: 'bg-emerald-50 text-emerald-700',
  }
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-xl border bg-card p-4 shadow-sm card-lift',
        onClick && 'cursor-pointer'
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
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        {icon ? <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', toneMap[tone])}>{icon}</span> : null}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-16" />
      ) : (
        <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
      )}
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
