'use client'

import { ReactNode, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Lock,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { Reveal3D, RevealSide } from '@/components/shared/reveal'

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

const DATE_FMT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function fmtDate(value?: string | null): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return DATE_FMT.format(d)
}

export function fmtINR(paise: number | null | undefined): string {
  if (paise == null) return '-'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100)
}

/** Honest 403 detection from thrown API error messages (stable server copy). */
export function isPermissionError(message: string | null | undefined): boolean {
  return !!message && /permission|require the finance|only the super admin/i.test(message)
}

/** 401 detection -> administrator session is no longer valid. */
export function isAuthError(message: string | null | undefined): boolean {
  return !!message && /administrator authentication required/i.test(message)
}

/* ------------------------------------------------------------------ */
/* Page scaffolding                                                    */
/* ------------------------------------------------------------------ */

/**
 * Page header block that flies in with the shared 3D toolkit (Reveal3D).
 * Transform/opacity only — the old blur-filter entrance is gone (repaints).
 */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  const reduce = useReducedMotion()
  return (
    <Reveal3D
      amount={9}
      lift={26}
      className="relative flex flex-wrap items-start justify-between gap-3"
    >
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {description ? <p className="mt-0.5 text-sm text-ink-soft">{description}</p> : null}
        <span
          aria-hidden
          className="relative mt-2 block h-[2px] w-14 overflow-hidden rounded-full bg-gradient-to-r from-brand via-cyan to-violet opacity-80"
        >
          <motion.span
            aria-hidden
            className="absolute inset-0 bg-white/70"
            initial={reduce ? undefined : { x: ['-110%', '110%'] }}
            animate={reduce ? undefined : { x: ['-110%', '110%'] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.6 }}
          />
        </span>
      </div>
      {actions ? (
        <RevealSide direction="right" distance={22} delay={0.1}>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </RevealSide>
      ) : null}
    </Reveal3D>
  )
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="border-b border-line bg-muted/40 px-4 py-2.5">
        <div className="flex gap-4">
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className="h-3 w-20" />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-line/60 px-4 py-3 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-3.5" style={{ width: c === 0 ? '22%' : '14%' }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function LoadError({
  message,
  onRetry,
}: {
  message: string | null
  onRetry: () => void
}) {
  if (message && isAuthError(message)) {
    return (
      <div className="liquid-glass flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
        <div className="glass-chip mb-3 flex h-12 w-12 items-center justify-center rounded-full text-red-500">
          <Lock className="h-5 w-5" aria-hidden />
        </div>
        <p className="font-medium text-ink">Your administrator session has ended</p>
        <p className="mt-1 max-w-sm text-sm text-ink-soft">
          Sign in again to continue managing the platform.
        </p>
      </div>
    )
  }
  if (message && isPermissionError(message)) {
    return (
      <div className="liquid-glass flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
        <div className="glass-chip neon-teal mb-3 flex h-12 w-12 items-center justify-center rounded-full text-brand-strong">
          <ShieldAlert className="h-5 w-5" aria-hidden />
        </div>
        <p className="font-medium text-ink">Permission denied</p>
        <p className="mt-1 max-w-sm text-sm text-ink-soft">
          Your role does not include access to this area. The platform owner can adjust role permissions.
        </p>
      </div>
    )
  }
  return (
    <div className="liquid-glass flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
      <div className="glass-chip mb-3 flex h-12 w-12 items-center justify-center rounded-full text-warn">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </div>
      <p className="font-medium text-ink">Could not load data</p>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{message || 'Something went wrong.'}</p>
      <Button
        variant="outline"
        size="sm"
        className="liquid-btn liquid-btn-ghost mt-4 h-9 px-4"
        onClick={onRetry}
      >
        <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Retry
      </Button>
    </div>
  )
}

export function Pager({
  page,
  pages,
  onChange,
  total,
}: {
  page: number
  pages: number
  onChange: (page: number) => void
  total?: number
}) {
  if (pages <= 1) {
    return total != null ? (
      <p className="px-1 py-3 text-xs text-ink-soft">{total} record{total === 1 ? '' : 's'}</p>
    ) : null
  }
  return (
    <div className="flex items-center justify-between px-1 py-3">
      <p className="text-xs text-ink-soft">
        Page {page} of {pages}
        {total != null ? ` - ${total} records` : ''}
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft className="mr-1 h-3.5 w-3.5" aria-hidden /> Prev
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          Next <ChevronRight className="ml-1 h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Confirmation dialogs for sensitive operations                       */
/* ------------------------------------------------------------------ */

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="liquid-btn liquid-btn-ghost">Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={cn(
              !destructive && 'liquid-btn liquid-btn-primary',
              destructive && 'bg-danger-soft text-white hover:bg-danger-soft/90'
            )}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Destructive operations require a typed reason (audited server-side). */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  minChars,
  confirmLabel,
  submitting,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  minChars: number
  confirmLabel: string
  submitting?: boolean
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const valid = reason.trim().length >= minChars

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setReason('')
        onOpenChange(next)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <Textarea
          aria-label="Reason"
          placeholder={`Explain why (minimum ${minChars} characters). This is recorded in the audit log.`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="min-h-24"
        />
        <p className={cn('text-xs', valid ? 'text-good' : 'text-ink-soft')}>
          {reason.trim().length}/{minChars} characters minimum
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting} className="liquid-btn liquid-btn-ghost">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={!valid || submitting}
            className="liquid-btn liquid-btn-primary"
            onClick={(e) => {
              e.preventDefault()
              if (!valid || submitting) return
              onConfirm(reason.trim())
            }}
          >
            {submitting ? 'Working...' : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
