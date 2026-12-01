'use client'

import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Chip, CASE_STATUS_LABEL, CASE_STATUS_TONE, ErrorPanel, ListSkeleton, PageHeader, timeAgo } from '../ui'
import { Reveal3D } from '@/components/shared/reveal'
import { useApi } from '@/lib/use-api'
import type { DashboardNav } from '../types'
import { ArrowRight, MessagesSquare } from 'lucide-react'

interface CasesPayload {
  cases: Array<{
    id: string
    ref: string
    status: string
    qr: { name: string; ref: string }
    updatedAt: string
    messages: Array<{ id: string; senderType: string; content: string; createdAt: string }>
    _count: { messages: number }
  }>
}

export default function MessagesView({ nav }: { nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<CasesPayload>('/api/lost-found')
  const cases = (data?.cases ?? []).filter((c) => c._count.messages > 0)

  return (
    <div>
      <PageHeader title="Messages" description="Conversations with finders, grouped by case. Owner replies are private to you.">
        <Button variant="outline" className="h-11" onClick={refresh}>
          Refresh
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={4} />
      ) : cases.length === 0 ? (
        <EmptyState
          icon={<MessagesSquare className="size-5" aria-hidden />}
          title="No conversations yet"
          description="When a finder messages you through a scan page, the thread shows up here."
        />
      ) : (
        <Reveal3D>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{cases.length} conversation{cases.length === 1 ? '' : 's'}</CardTitle>
            </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line">
              {cases.map((c) => {
                const last = c.messages[0]
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => nav.openCase(c.id)}
                      className="flex w-full flex-wrap items-start gap-3 py-3.5 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-ink">{c.qr.name}</span>
                          <Chip tone={CASE_STATUS_TONE[c.status] ?? 'neutral'}>
                            {CASE_STATUS_LABEL[c.status] ?? c.status}
                          </Chip>
                          <span className="font-mono text-[11px] text-ink-soft">{c.ref}</span>
                        </div>
                        {last ? (
                          <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
                            <span className="font-medium text-ink">
                              {last.senderType === 'OWNER' ? 'You: ' : 'Finder: '}
                            </span>
                            {last.content}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-xs text-ink-soft">{timeAgo(last?.createdAt ?? c.updatedAt)}</span>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-ink-soft" aria-hidden />
                    </button>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
        </Reveal3D>
      )}
    </div>
  )
}
