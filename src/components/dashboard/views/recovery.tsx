'use client'

import { useMemo, useState } from 'react'
import { useApi } from '@/lib/use-api'
import { MetricCard } from '@/components/shared/metric-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Chip, CASE_STATUS_LABEL, CASE_STATUS_TONE, ErrorPanel, ListSkeleton, PageHeader, timeAgo } from '../ui'
import { Reveal3D } from '@/components/shared/reveal'
import { Counter } from '@/components/shared/scroll-3d'
import type { DashboardNav } from '../types'
import { ArrowRight } from 'lucide-react'

interface CasesPayload {
  cases: Array<{
    id: string
    ref: string
    status: string
    qr: { name: string; ref: string }
    updatedAt: string
    _count: { messages: number }
  }>
  counts: { lost: number; openCases: number; recovered: number; newReports: number }
}

const STATUS_FILTERS = [
  { value: 'all', label: 'All cases' },
  { value: 'open', label: 'Open only' },
  { value: 'RECOVERED', label: 'Recovered' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'DISPUTED', label: 'Disputed' },
]

export default function RecoveryView({ nav }: { nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<CasesPayload>('/api/lost-found')
  const [filter, setFilter] = useState('all')

  const cases = useMemo(() => {
    const list = data?.cases ?? []
    if (filter === 'all') return list
    if (filter === 'open') return list.filter((c) => !['RECOVERED', 'CLOSED', 'DISPUTED'].includes(c.status))
    return list.filter((c) => c.status === filter)
  }, [data, filter])

  return (
    <div>
      <PageHeader title="Recovery cases" description="Every case from first report to happy reunion.">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger aria-label="Filter cases" className="h-11 w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCard label="Open" value={<Counter value={data?.counts.openCases ?? 0} />} loading={loading} tone="warn" />
          <MetricCard label="Recovered" value={<Counter value={data?.counts.recovered ?? 0} />} loading={loading} tone="good" />
          <MetricCard label="Lost items" value={<Counter value={data?.counts.lost ?? 0} />} loading={loading} />
          <MetricCard label="New reports" value={<Counter value={data?.counts.newReports ?? 0} />} loading={loading} />
        </div>
      )}

      {loading && !error ? (
        <ListSkeleton rows={4} />
      ) : !error && cases.length === 0 ? (
        <EmptyState
          icon={<ArrowRight className="size-5" aria-hidden />}
          title="No cases in this view"
          description="When a finder reports one of your QR identities, the case appears here and tracks until recovery."
        />
      ) : !error ? (
        <Reveal3D>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{cases.length} case{cases.length === 1 ? '' : 's'}</CardTitle>
            </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line">
              {cases.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => nav.openCase(c.id)}
                    className="flex min-h-14 w-full flex-wrap items-center gap-2 py-3 text-left"
                  >
                    <Chip tone={CASE_STATUS_TONE[c.status] ?? 'neutral'}>
                      {CASE_STATUS_LABEL[c.status] ?? c.status}
                    </Chip>
                    <span className="truncate text-sm font-medium text-ink">{c.qr.name}</span>
                    <span className="font-mono text-[11px] text-ink-soft">{c.ref}</span>
                    <span className="ml-auto text-xs text-ink-soft">
                      {c._count.messages} msg · {timeAgo(c.updatedAt)}
                    </span>
                    <ArrowRight className="size-4 text-ink-soft" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        </Reveal3D>
      ) : null}
    </div>
  )
}
