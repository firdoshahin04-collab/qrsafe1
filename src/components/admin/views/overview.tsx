'use client'

import {
  Activity,
  ClipboardList,
  FileQuestion,
  HeartHandshake,
  History,
  LifeBuoy,
  PackageCheck,
  PackageMinus,
  PackageX,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Reveal, Reveal3D, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Counter, Float3D, PerspectiveGrid } from '@/components/shared/scroll-3d'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { MetricCard } from '@/components/shared/metric-card'
import { Skeleton } from '@/components/ui/skeleton'
import { useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import type { AdminViewKey } from '../shell'
import { AdminPageHeader, fmtDate, LoadError } from '../kit'

interface OverviewData {
  metrics: {
    customers: number
    activeCustomers: number
    totalQrs: number
    activeQrs: number
    pausedQrs: number
    revokedQrs: number
    orders: number
    pendingPayments: number
    lowStock: number
    outOfStock: number
    openTickets: number
    securityAlerts: number
    newReports: number
    lostCases: number
    recoveredCases: number
  }
  monthly: { month: string; scans: number }[]
  recentActions: { id: string; action: string; actorName: string; target: string | null; createdAt: string }[]
  auditChainOk: boolean
}

const MONTH_LABEL = new Intl.DateTimeFormat('en-IN', { month: 'short' })

function monthLabel(key: string): string {
  const d = new Date(`${key}-01T00:00:00`)
  return Number.isNaN(d.getTime()) ? key : MONTH_LABEL.format(d)
}

const ACTION_TONE: Record<string, string> = {
  CUSTOMER_SUSPENDED: 'bg-red-50 text-red-600',
  CUSTOMER_UNSUSPENDED: 'bg-emerald-50 text-emerald-600',
  QR_DISABLED: 'bg-red-50 text-red-600',
  REFUND_PROCESSED: 'bg-orange-50 text-orange-600',
  ADMIN_LOGIN_SUCCESS: 'bg-mint text-brand-strong',
}

export default function OverviewView({ onNavigate }: { onNavigate: (v: AdminViewKey) => void }) {
  const { data, error, loading, refresh } = useApi<OverviewData>('/api/admin/overview')

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Overview" description="Platform health at a glance." />
        <Reveal y={14}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.08} y={14}>
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </Reveal>
      </div>
    )
  }

  if (error) return <LoadError message={error} onRetry={refresh} />
  if (!data) return null

  const m = data.metrics
  const recoveryRate = m.lostCases > 0 ? Math.round((m.recoveredCases / m.lostCases) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <AdminPageHeader title="Overview" description="Platform health at a glance." />
        <Reveal delay={0.25} y={10}>
        <span
          className={cn(
            'liquid-chip inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium',
            data.auditChainOk
              ? 'neon-teal border border-emerald-200/60 text-emerald-700'
              : 'border border-red-200/60 text-red-600'
          )}
        >
          {data.auditChainOk ? (
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <ShieldX className="h-3.5 w-3.5" aria-hidden />
          )}
          Audit chain {data.auditChainOk ? 'verified' : 'broken'}
        </span>
        </Reveal>
      </div>

      {/* Stat tiles — MetricCard animates itself; Stagger only marks the grid
          as an FX scope so the auto-reveal engine never double-animates it. */}
      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4" step={0.05}>
        <MetricCard
          label="Customers"
          value={<Counter value={m.customers} />}
          icon={<Users className="h-4 w-4" aria-hidden />}
          tone="default"
          hint={`${m.activeCustomers} active`}
          onClick={() => onNavigate('customers')}
        />
        <div className="fx-ring h-full rounded-xl">
          <MetricCard
            label="QR identities"
            value={<Counter value={m.totalQrs} />}
            icon={<QrCode className="h-4 w-4" aria-hidden />}
            tone="brand"
            hint={`${m.activeQrs} active / ${m.pausedQrs} paused / ${m.revokedQrs} revoked`}
            onClick={() => onNavigate('qrs')}
          />
        </div>
        <MetricCard
          label="Orders"
          value={<Counter value={m.orders} />}
          icon={<ClipboardList className="h-4 w-4" aria-hidden />}
          tone="default"
          hint={`${m.pendingPayments} payments pending`}
          onClick={() => onNavigate('orders')}
        />
        <MetricCard
          label="Low stock"
          value={<Counter value={m.lowStock} />}
          icon={<PackageMinus className="h-4 w-4" aria-hidden />}
          tone={m.lowStock > 0 ? 'warn' : 'good'}
          hint="At or below threshold"
          onClick={() => onNavigate('inventory')}
        />
        <MetricCard
          label="Out of stock"
          value={<Counter value={m.outOfStock} />}
          icon={<PackageX className="h-4 w-4" aria-hidden />}
          tone={m.outOfStock > 0 ? 'danger' : 'good'}
          hint="Needs restocking"
          onClick={() => onNavigate('inventory')}
        />
        <MetricCard
          label="Open tickets"
          value={<Counter value={m.openTickets} />}
          icon={<LifeBuoy className="h-4 w-4" aria-hidden />}
          tone={m.openTickets > 0 ? 'warn' : 'good'}
          hint="Support queue"
          onClick={() => onNavigate('support')}
        />
        <MetricCard
          label="Security alerts"
          value={<Counter value={m.securityAlerts} />}
          icon={<ShieldAlert className="h-4 w-4" aria-hidden />}
          tone={m.securityAlerts > 0 ? 'danger' : 'good'}
          hint="Medium/High, last 7 days"
          onClick={() => onNavigate('security')}
        />
        <MetricCard
          label="New found reports"
          value={<Counter value={m.newReports} />}
          icon={<FileQuestion className="h-4 w-4" aria-hidden />}
          tone={m.newReports > 0 ? 'warn' : 'good'}
          hint="Awaiting owner review"
        />
        <MetricCard
          label="Lost cases"
          value={<Counter value={m.lostCases} />}
          icon={<HeartHandshake className="h-4 w-4" aria-hidden />}
          tone="default"
          hint={`${recoveryRate}% recovered`}
        />
        <MetricCard
          label="Recovered"
          value={<Counter value={m.recoveredCases} />}
          icon={<PackageCheck className="h-4 w-4" aria-hidden />}
          tone="good"
          hint="Items reunited with owners"
        />
      </Stagger>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal3D delay={0.08} lift={40} amount={10}>
        <section className="liquid-glass relative overflow-hidden rounded-xl p-5" aria-label="Monthly scans">
          <FloatingOrbs count={4} className="opacity-50" />
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Float3D y={6}>
                <span
                  aria-hidden
                  className="glass-chip neon-teal flex h-9 w-9 items-center justify-center rounded-xl text-brand"
                >
                  <Activity className="h-4 w-4" aria-hidden />
                </span>
              </Float3D>
              <h3 className="font-display text-sm font-semibold text-ink">Scans per month</h3>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <Activity className="h-3.5 w-3.5" aria-hidden /> last 6 months
            </span>
          </div>
          <PerspectiveGrid tilt={10}>
            <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e8ea" />
                <XAxis
                  dataKey="month"
                  tickFormatter={monthLabel}
                  tick={{ fontSize: 11, fill: '#647185' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 11, fill: '#647185' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <ReTooltip
                  formatter={(value: number | string) => [`${value} scans`, 'Scans']}
                  cursor={{ fill: 'rgba(18,184,166,0.08)' }}
                  contentStyle={{ borderRadius: 10, border: '1px solid #e3e8ea', fontSize: 12 }}
                />
                <Bar dataKey="scans" fill="#12b8a6" radius={[5, 5, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </PerspectiveGrid>
        </section>
        </Reveal3D>

        <Reveal3D delay={0.2} lift={40} amount={10}>
        <section className="liquid-glass relative overflow-hidden rounded-xl p-5" aria-label="Recent administrator actions">
          <div className="mb-4 flex items-center gap-2.5">
            <Float3D y={6}>
              <span
                aria-hidden
                className="glass-chip neon-teal flex h-9 w-9 items-center justify-center rounded-xl text-brand"
              >
                <History className="h-4 w-4" aria-hidden />
              </span>
            </Float3D>
            <h3 className="font-display text-sm font-semibold text-ink">Recent administrator actions</h3>
          </div>
          {data.recentActions.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-soft">No actions recorded yet.</p>
          ) : (
            <Stagger step={0.06} firstDelay={0.1}>
              <ul className="space-y-1">
                {data.recentActions.slice(0, 6).map((a) => (
                  <li key={a.id}>
                    <StaggerItem className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted/50">
                      <span
                        className={cn(
                          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                          ACTION_TONE[a.action] ?? 'bg-secondary text-ink-soft'
                        )}
                        aria-hidden
                      >
                        {a.actorName.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] text-ink">
                          <span className="font-medium">{a.actorName}</span>
                          <span className="text-ink-soft"> - {a.action.replaceAll('_', ' ').toLowerCase()}</span>
                          {a.target ? <span className="text-ink-soft"> on {a.target}</span> : null}
                        </p>
                        <p className="text-[11px] text-ink-soft">{fmtDate(a.createdAt)}</p>
                      </div>
                    </StaggerItem>
                  </li>
                ))}
              </ul>
            </Stagger>
          )}
        </section>
        </Reveal3D>
      </div>
    </div>
  )
}
