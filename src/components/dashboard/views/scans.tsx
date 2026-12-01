'use client'

import { useMemo, useState } from 'react'
import { useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader, Chip, SCAN_RESULT_TONE, ErrorPanel, ListSkeleton, PURPOSE_META, fmtDateTime, timeAgo } from '../ui'
import { Reveal3D } from '@/components/shared/reveal'
import type { DashboardNav } from '../types'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ScanLine } from 'lucide-react'

interface ScansPayload {
  scans: Array<{
    id: string
    result: string
    scanType: string
    createdAt: string
    qr: { name: string; ref: string; purpose: string }
  }>
  monthlyAggregate: Record<string, number>
  totalScans: number
}

interface QrsPayload {
  qrs: Array<{ id: string; name: string; ref: string }>
}

export default function ScansView({ nav }: { nav?: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<ScansPayload>('/api/scans')
  const qrs = useApi<QrsPayload>('/api/qrs?sort=name')
  const [qrFilter, setQrFilter] = useState('all')

  const scans = useMemo(() => {
    const list = data?.scans ?? []
    if (qrFilter === 'all') return list
    const qr = (qrs.data?.qrs ?? []).find((q) => q.id === qrFilter)
    if (!qr) return list
    return list.filter((s) => s.qr.ref === qr.ref)
  }, [data, qrFilter, qrs.data])

  const chartData = useMemo(() => {
    const agg = data?.monthlyAggregate ?? {}
    const keys = Object.keys(agg)
      .sort()
      .slice(-6)
      .map((k) => ({ month: k.slice(5), scans: agg[k] }))
    return keys
  }, [data])

  return (
    <div>
      <PageHeader
        title="Scan log"
        description={`Every scan of your codes - ${data?.totalScans ?? 0} total. Strangers never see your private data here.`}
      >
        <Select value={qrFilter} onValueChange={setQrFilter}>
          <SelectTrigger aria-label="Filter scans by identity" className="h-11 w-[210px]">
            <SelectValue placeholder="All identities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All identities</SelectItem>
            {(qrs.data?.qrs ?? []).map((q) => (
              <SelectItem key={q.id} value={q.id}>
                {q.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : (
        <div className="space-y-6">
          <Reveal3D>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Scans per month</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-48 animate-pulse rounded-lg bg-muted" aria-hidden />
                ) : chartData.length === 0 ? (
                  <p className="text-sm text-ink-soft">No scan data yet.</p>
                ) : (
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                        <ChartTooltip
                          cursor={{ fill: 'rgba(18,184,166,0.08)' }}
                          contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }}
                        />
                        <Bar dataKey="scans" name="Scans" fill="#12B8A6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </Reveal3D>

          {loading ? (
            <ListSkeleton rows={5} />
          ) : scans.length === 0 ? (
            <EmptyState
              icon={<ScanLine className="size-5" aria-hidden />}
              title={qrFilter === 'all' ? 'No scans yet' : 'No scans for this identity'}
              description="Scans appear here the moment someone scans one of your QR codes."
            />
          ) : (
            <Reveal3D delay={0.05}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-0">
                    {scans.map((s, i) => {
                      const meta = PURPOSE_META[s.qr.purpose]
                      return (
                        <li
                          key={s.id}
                          className={`relative flex flex-wrap items-center gap-x-3 gap-y-1 py-3 ${i > 0 ? 'border-t border-line' : ''}`}
                        >
                          <Chip tone={SCAN_RESULT_TONE[s.result] ?? 'neutral'}>{s.result}</Chip>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{s.qr.name}</p>
                            <p className="font-mono text-[11px] text-ink-soft">{s.qr.ref}</p>
                          </div>
                          {meta ? <Chip tone="brand">{meta.label}</Chip> : null}
                          <span className="ml-auto text-right text-xs text-ink-soft">
                            <span className="block sm:hidden">{timeAgo(s.createdAt)}</span>
                            <span className="hidden sm:block">{fmtDateTime(s.createdAt)}</span>
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                </CardContent>
              </Card>
            </Reveal3D>
          )}
        </div>
      )}
    </div>
  )
}
