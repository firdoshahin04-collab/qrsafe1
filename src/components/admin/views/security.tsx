'use client'

import { Flag, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { RevealSide, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { apiPatch, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, fmtDate, LoadError, TableSkeleton } from '../kit'

interface SecurityEventRow {
  id: string
  category: string
  severity: string
  actor: string | null
  detail: string | null
  createdAt: string
}

interface AbuseReportRow {
  id: string
  qrRef: string | null
  caseRef: string | null
  reporter: string | null
  reason: string
  detail: string | null
  status: string
  createdAt: string
}

interface SecurityData {
  events: SecurityEventRow[]
  abuse: AbuseReportRow[]
  weeklyFails: Record<string, number>
}

const ABUSE_STATUSES = ['OPEN', 'REVIEWED', 'ACTION_TAKEN', 'DISMISSED'] as const

const ABUSE_STATUS_STYLE: Record<string, string> = {
  OPEN: 'border-amber-200 bg-amber-50 text-amber-700',
  REVIEWED: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  ACTION_TAKEN: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  DISMISSED: 'border-line bg-secondary text-ink-soft',
}

const SEVERITY_DOT: Record<string, string> = {
  HIGH: 'bg-red-500',
  MEDIUM: 'bg-amber-500',
  LOW: 'bg-slate-400',
}

const SEVERITY_LABEL: Record<string, string> = {
  HIGH: 'border-red-200 bg-red-50 text-red-600',
  MEDIUM: 'border-amber-200 bg-amber-50 text-amber-700',
  LOW: 'border-line bg-secondary text-ink-soft',
}

export default function SecurityView() {
  const { admin } = useAdminSession()
  const canManageAbuse = admin.permissions.includes('abuse.manage')
  const { data, error, loading, refresh } = useApi<SecurityData>('/api/admin/security')

  async function setAbuseStatus(report: AbuseReportRow, status: string) {
    try {
      await apiPatch('/api/admin/security', { id: report.id, type: 'abuse', status })
      toast.success(`Report ${status.replaceAll('_', ' ').toLowerCase()}`)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Update failed')
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Security"
        description="Event feed and abuse reports. No raw tokens or PII are retained."
      />

      {loading && !data ? (
        <TableSkeleton rows={6} cols={4} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : !data ? null : (
        <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
          {/* Event feed */}
          <RevealSide direction="left" delay={0.06} distance={56}>
          <section className="liquid-glass relative overflow-hidden rounded-xl" aria-label="Security events">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h3 className="font-display text-sm font-semibold text-ink">Event feed</h3>
              <span className="text-xs text-ink-soft">last 50 events</span>
            </div>
            <div className="flex flex-wrap gap-2 border-b border-line bg-muted/30 px-4 py-2.5">
              {Object.keys(data.weeklyFails).length === 0 ? (
                <span className="text-xs text-ink-soft">No auth failures in the last 7 days.</span>
              ) : (
                Object.entries(data.weeklyFails).map(([category, count]) => (
                  <span
                    key={category}
                    className="liquid-chip rounded-full px-2.5 py-1 text-[11px] text-ink-soft"
                  >
                    {category.replaceAll('_', ' ')}: <span className="font-semibold tabular-nums text-ink">{count}</span>
                  </span>
                ))
              )}
            </div>
            {data.events.length === 0 ? (
              <EmptyState
                icon={<ShieldAlert className="h-5 w-5" aria-hidden />}
                title="No security events"
                description="The platform has recorded no security events yet."
                className="border-0 bg-transparent"
              />
            ) : (
              <ul className="divide-y divide-line/70">
                {data.events.map((ev) => (
                  <li key={ev.id} className="flex items-start gap-3 px-4 py-2.5">
                    <span
                      className={cn('mt-2 h-2 w-2 shrink-0 rounded-full', SEVERITY_DOT[ev.severity] ?? 'bg-slate-400')}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-medium text-ink">{ev.category.replaceAll('_', ' ')}</span>
                        <Badge variant="outline" className={cn('text-[10px]', SEVERITY_LABEL[ev.severity] ?? 'border-line')}>
                          {ev.severity}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-soft">
                        {ev.detail ?? '-'}
                        {ev.actor ? ` - ${ev.actor}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-ink-soft">{fmtDate(ev.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          </RevealSide>

          {/* Abuse reports */}
          <RevealSide direction="right" delay={0.16} distance={56}>
          <section aria-label="Abuse reports">
            <h3 className="mb-3 font-display text-sm font-semibold text-ink">
              Abuse reports
              <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-soft">
                {data.abuse.length}
              </span>
            </h3>
            {data.abuse.length === 0 ? (
              <EmptyState
                icon={<Flag className="h-5 w-5" aria-hidden />}
                title="No abuse reports"
                description="Reports filed by customers appear here for triage."
              />
            ) : (
              <Stagger className="space-y-2.5">
                {data.abuse.map((r) => (
                  <StaggerItem key={r.id}>
                  <div className="glass-hover rounded-xl border border-line bg-card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-ink">
                          {r.qrRef ? `QR ${r.qrRef}` : 'Platform report'}
                          {r.caseRef ? <span className="text-ink-soft"> - case {r.caseRef}</span> : null}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-soft">{fmtDate(r.createdAt)}</p>
                      </div>
                      <Badge variant="outline" className={cn('shrink-0 text-[10px]', ABUSE_STATUS_STYLE[r.status] ?? 'border-line')}>
                        {r.status.replaceAll('_', ' ')}
                      </Badge>
                    </div>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-ink">{r.reason}</p>
                    {r.detail ? <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{r.detail}</p> : null}
                    {canManageAbuse ? (
                      <div className="mt-3">
                        <Select value={r.status} onValueChange={(v) => setAbuseStatus(r, v)}>
                          <SelectTrigger className="h-9 w-full" aria-label="Set abuse report status">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ABUSE_STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s.replaceAll('_', ' ')}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-ink-soft">Triage requires the Security Reviewer role.</p>
                    )}
                  </div>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>
          </RevealSide>
        </div>
      )}
    </div>
  )
}
