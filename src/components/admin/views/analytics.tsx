'use client'

import { Activity, IndianRupee, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MetricCard } from '@/components/shared/metric-card'
import { Reveal3D, RevealSide, Stagger } from '@/components/shared/reveal'
import { Counter } from '@/components/shared/scroll-3d'
import { Skeleton } from '@/components/ui/skeleton'
import { useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { AdminPageHeader, fmtINR, LoadError } from '../kit'

interface AnalyticsData {
  scanMonthly: { month: string; scans: number }[]
  signupMonthly: { month: string; signups: number }[]
  revenue: number
  ordersByStatus: Record<string, number>
  recovery: { total: number; recovered: number }
  topCategories: { category: string; _count: { category: number } }[]
}

const MONTH_LABEL = new Intl.DateTimeFormat('en-IN', { month: 'short' })

function monthLabel(key: string): string {
  const d = new Date(`${key}-01T00:00:00`)
  return Number.isNaN(d.getTime()) ? key : MONTH_LABEL.format(d)
}

const ORDER_STATUS_TONE: Record<string, string> = {
  PLACED: 'bg-ink-soft',
  CONFIRMED: 'bg-cyan-500',
  PACKED: 'bg-ink',
  SHIPPED: 'bg-brand',
  DELIVERED: 'bg-good',
  CANCELLED: 'bg-danger-soft',
}

export default function AnalyticsView() {
  const { data, error, loading, refresh } = useApi<AnalyticsData>('/api/admin/analytics')

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Analytics" description="Aggregated trends. No personal data, ever." />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  if (error) return <LoadError message={error} onRetry={refresh} />
  if (!data) return null

  const recoveryRate = data.recovery.total > 0 ? Math.round((data.recovery.recovered / data.recovery.total) * 100) : 0
  const maxStatus = Math.max(1, ...Object.values(data.ordersByStatus))
  const topCategoryMax = Math.max(1, ...data.topCategories.map((c) => c._count.category))

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Analytics" description="Aggregated trends. No personal data, ever." />

      {/* Metric tiles — Stagger marks the grid an FX scope (no double reveals) */}
      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4" step={0.05}>
        <MetricCard
          label="Revenue collected"
          value={fmtINR(data.revenue)}
          icon={<IndianRupee className="h-4 w-4" aria-hidden />}
          tone="good"
          hint="All-time, paid orders"
        />
        <MetricCard
          label="Recovery cases"
          value={<Counter value={data.recovery.total} />}
          icon={<Activity className="h-4 w-4" aria-hidden />}
          tone="default"
          hint="Opened in last 6 months"
        />
        <MetricCard
          label="Recovery rate"
          value={`${recoveryRate}%`}
          icon={<TrendingUp className="h-4 w-4" aria-hidden />}
          tone="brand"
          hint={`${data.recovery.recovered} recovered`}
        />
        <MetricCard
          label="Signups"
          value={<Counter value={data.signupMonthly.reduce((s, m) => s + m.signups, 0)} />}
          tone="default"
          hint="Last 6 months"
        />
      </Stagger>

      <div className="grid gap-4 lg:grid-cols-2">
        <RevealSide direction="left" delay={0.08} distance={56}>
        <section className="liquid-glass relative overflow-hidden rounded-xl p-5" aria-label="Scan trends">
          <h3 className="mb-4 font-display text-sm font-semibold text-ink">Scans per month</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.scanMonthly} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e8ea" />
                <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11, fill: '#647185' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#647185' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <ReTooltip
                  formatter={(value: number | string) => [`${value} scans`, 'Scans']}
                  cursor={{ fill: 'rgba(18,184,166,0.08)' }}
                  contentStyle={{ borderRadius: 10, border: '1px solid #e3e8ea', fontSize: 12 }}
                />
                <Bar dataKey="scans" fill="#12b8a6" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        </RevealSide>

        <RevealSide direction="right" delay={0.16} distance={56}>
        <section className="liquid-glass relative overflow-hidden rounded-xl p-5" aria-label="Signup trends">
          <h3 className="mb-4 font-display text-sm font-semibold text-ink">New customers per month</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.signupMonthly} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e8ea" />
                <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11, fill: '#647185' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#647185' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <ReTooltip
                  formatter={(value: number | string) => [`${value} signups`, 'Signups']}
                  cursor={{ fill: 'rgba(69,203,232,0.1)' }}
                  contentStyle={{ borderRadius: 10, border: '1px solid #e3e8ea', fontSize: 12 }}
                />
                <Bar dataKey="signups" fill="#45cbe8" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        </RevealSide>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal3D delay={0.12} lift={36} amount={10}>
        <section className="liquid-glass relative overflow-hidden rounded-xl p-5" aria-label="Orders by status">
          <h3 className="mb-4 font-display text-sm font-semibold text-ink">Orders by status</h3>
          {Object.keys(data.ordersByStatus).length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-soft">No orders yet.</p>
          ) : (
            <ul className="space-y-3">
              {Object.entries(data.ordersByStatus)
                .sort((a, b) => b[1] - a[1])
                .map(([status, count]) => (
                  <li key={status}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{status.charAt(0) + status.slice(1).toLowerCase()}</span>
                      <span className="tabular-nums text-ink-soft">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className={cn('h-full rounded-full', ORDER_STATUS_TONE[status] ?? 'bg-ink-soft')}
                        style={{ width: `${Math.round((count / maxStatus) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>
        </Reveal3D>

        <Reveal3D delay={0.22} lift={36} amount={10}>
        <section className="liquid-glass relative overflow-hidden rounded-xl p-5" aria-label="Top QR categories">
          <h3 className="mb-4 font-display text-sm font-semibold text-ink">Top QR categories</h3>
          {data.topCategories.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-soft">No identities created yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.topCategories.map((c) => (
                <li key={c.category}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium capitalize text-ink">{c.category.replaceAll('_', ' ').toLowerCase()}</span>
                    <span className="tabular-nums text-ink-soft">{c._count.category}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((c._count.category / topCategoryMax) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        </Reveal3D>
      </div>
    </div>
  )
}
