'use client'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const QR_STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
  AWAITING_ACTIVATION: 'bg-amber-50 text-amber-700 border-amber-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PAUSED: 'bg-orange-50 text-orange-700 border-orange-200',
  REVOKED: 'bg-red-50 text-red-600 border-red-200',
  EXPIRED: 'bg-slate-100 text-slate-500 border-slate-200',
}

const QR_STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Draft',
  AWAITING_ACTIVATION: 'Awaiting Activation',
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  REVOKED: 'Revoked',
  EXPIRED: 'Expired',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant="outline" className={cn('font-medium', QR_STATUS_STYLE[status] ?? 'bg-slate-100 text-slate-600', className)}>
      <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {QR_STATUS_LABEL[status] ?? status}
    </Badge>
  )
}

export const QR_STATUS_LABELS = QR_STATUS_LABEL
