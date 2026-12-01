'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, useApi } from '@/lib/use-api'
import { MetricCard } from '@/components/shared/metric-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Chip, CASE_STATUS_LABEL, CASE_STATUS_TONE, ErrorPanel, ListSkeleton, PageHeader, fmtDate, showErr, timeAgo } from '../ui'
import { Reveal3D, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Counter } from '@/components/shared/scroll-3d'
import type { DashboardNav } from '../types'
import { ArrowRight, MapPin, PackageSearch, Undo2 } from 'lucide-react'

interface LostFoundPayload {
  lostItems: Array<{
    id: string
    name: string
    category: string
    state: string
    lostAt: string | null
    qr: { ref: string; name: string; status: string } | null
  }>
  reports: Array<{
    id: string
    message: string
    placeFound: string
    foundAt: string | null
    photo: string | null
    reporterContact: string | null
    status: string
    createdAt: string
    qr: { name: string; ref: string }
    case: { ref: string; id: string; status: string } | null
  }>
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

export default function LostFoundView({ nav }: { nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<LostFoundPayload>('/api/lost-found')
  const [busyId, setBusyId] = useState<string | null>(null)

  const markRecovered = async (itemId: string, name: string) => {
    setBusyId(itemId)
    try {
      await apiPatch('/api/items', { id: itemId, state: 'RECOVERED' })
      toast.success(`"${name}" marked recovered`)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const counts = data?.counts

  return (
    <div>
      <PageHeader title="Lost & found" description="Everything in motion: lost items, finder reports and open recovery cases.">
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={refresh}>
          Refresh
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCard label="Lost items" value={<Counter value={counts?.lost ?? 0} />} loading={loading} tone="warn" icon={<PackageSearch className="size-4" aria-hidden />} />
          <MetricCard label="Open cases" value={<Counter value={counts?.openCases ?? 0} />} loading={loading} tone="brand" icon={<ArrowRight className="size-4" aria-hidden />} />
          <MetricCard label="Recovered" value={<Counter value={counts?.recovered ?? 0} />} loading={loading} tone="good" icon={<Undo2 className="size-4" aria-hidden />} />
          <MetricCard label="New reports" value={<Counter value={counts?.newReports ?? 0} />} loading={loading} tone="default" />
        </div>
      )}

      {loading && !error ? (
        <ListSkeleton rows={4} />
      ) : !error ? (
        <div className="space-y-6">
          {/* Lost items */}
          <section aria-labelledby="lost-items">
            <Reveal3D>
              <Card>
                <CardHeader>
                  <CardTitle id="lost-items" className="text-base">
                    Lost items
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(data?.lostItems?.length ?? 0) === 0 ? (
                    <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-ink-soft">
                      Nothing lost right now. Mark items lost from the Items page or a QR card if that changes.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {data?.lostItems.map((item) => (
                        <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                            <p className="text-xs text-ink-soft">
                              {item.category} · lost {item.lostAt ? timeAgo(item.lostAt) : 'at an unknown time'}
                              {item.qr ? ` · ${item.qr.ref}` : ''}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            className="liquid-btn liquid-btn-ghost ml-auto h-11 gap-2 text-xs"
                            disabled={busyId === item.id}
                            onClick={() => markRecovered(item.id, item.name)}
                          >
                            <Undo2 className="size-4" aria-hidden /> Mark recovered
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </Reveal3D>
          </section>

          {/* Incoming found reports */}
          <section aria-labelledby="found-reports">
            <Reveal3D delay={0.05}>
              <Card>
                <CardHeader>
                  <CardTitle id="found-reports" className="text-base">
                    Incoming found reports
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(data?.reports?.length ?? 0) === 0 ? (
                    <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-ink-soft">
                      No finder reports yet. When someone scans your code and taps &quot;I found this&quot;, it lands here.
                    </p>
                  ) : (
                    <Stagger className="grid gap-3 md:grid-cols-2">
                      {data?.reports.map((r) => (
                        <StaggerItem key={r.id} className="h-full">
                          <div className="rounded-xl border border-line p-3">
                            <div className="flex gap-3">
                              {r.photo && r.photo.startsWith('data:') ? (
                                <img
                                  src={r.photo}
                                  alt={`Photo of found ${r.qr.name}`}
                                  className="h-16 w-16 shrink-0 rounded-lg border border-line object-cover"
                                />
                              ) : (
                                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                                  <PackageSearch className="size-5" aria-hidden />
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="truncate text-sm font-semibold text-ink">{r.qr.name}</p>
                                  <Chip tone={r.status === 'NEW' ? 'warn' : 'neutral'}>{r.status}</Chip>
                                </div>
                                <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{r.message}</p>
                                <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                                  <MapPin className="size-3" aria-hidden /> {r.placeFound || 'Place not given'} ·{' '}
                                  {fmtDate(r.foundAt)}
                                </p>
                                {r.reporterContact ? (
                                  <p className="text-xs text-ink-soft">Contact: {r.reporterContact}</p>
                                ) : null}
                              </div>
                            </div>
                            <div className="mt-2 flex items-center justify-end gap-2 border-t border-line pt-2">
                              {r.case ? (
                                <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11 text-xs" onClick={() => nav.openCase(r.case!.id)}>
                                  Open case {r.case.ref} <ArrowRight className="size-3.5" aria-hidden />
                                </Button>
                              ) : (
                                <p className="text-xs text-ink-soft">
                                  A case opens automatically when the finder starts a conversation.
                                </p>
                              )}
                            </div>
                          </div>
                        </StaggerItem>
                      ))}
                    </Stagger>
                  )}
                </CardContent>
              </Card>
            </Reveal3D>
          </section>

          {/* Cases */}
          <section aria-labelledby="recovery-cases">
            <Reveal3D delay={0.1}>
              <Card>
                <CardHeader>
                  <CardTitle id="recovery-cases" className="text-base">
                    Recovery cases
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(data?.cases?.length ?? 0) === 0 ? (
                    <EmptyState
                      icon={<ArrowRight className="size-5" aria-hidden />}
                      title="No recovery cases"
                      description="Cases appear here the moment a finder reports one of your QR identities."
                    />
                  ) : (
                    <ul className="divide-y divide-line">
                      {data?.cases.map((c) => (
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
                  )}
                </CardContent>
              </Card>
            </Reveal3D>
          </section>
        </div>
      ) : null}
    </div>
  )
}
