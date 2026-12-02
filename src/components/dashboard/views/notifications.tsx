'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Chip, ErrorPanel, ListSkeleton, PageHeader, fmtDateTime } from '../ui'
import { Reveal3D } from '@/components/shared/reveal'
import { notifyChanged } from '../shell'
import type { DashboardNav } from '../types'
import { Bell, CheckCheck } from 'lucide-react'

interface NotificationsPayload {
  notifications: Array<{
    id: string
    type: string
    title: string
    body: string
    link: string | null
    read: boolean
    createdAt: string
  }>
  unread: number
}

const TYPE_TONE: Record<string, 'good' | 'warn' | 'danger' | 'info' | 'brand' | 'neutral'> = {
  ITEM_LOST: 'danger',
  ITEM_RECOVERED: 'good',
  FOUND_REPORT: 'brand',
  QR_SCAN: 'info',
  QR_PAUSED: 'warn',
  SECURITY: 'danger',
  BILLING: 'neutral',
}

export default function NotificationsView({ nav }: { nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<NotificationsPayload>('/api/notifications')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')

  const types = useMemo(() => {
    const set = new Set<string>()
    for (const n of data?.notifications ?? []) set.add(n.type)
    return Array.from(set)
  }, [data])

  const list = useMemo(() => {
    let l = data?.notifications ?? []
    if (unreadOnly) l = l.filter((n) => !n.read)
    if (typeFilter !== 'all') l = l.filter((n) => n.type === typeFilter)
    return l
  }, [data, unreadOnly, typeFilter])

  const markOne = async (id: string, link: string | null) => {
    try {
      await apiPatch('/api/notifications', { id })
      notifyChanged()
      refresh()
      if (link) {
        // Links reference dashboard sections by name.
        nav.go(link as Parameters<typeof nav.go>[0])
      }
    } catch {
      // Marking read is best-effort; navigation still happens.
      if (link) nav.go(link as Parameters<typeof nav.go>[0])
    }
  }

  const markAll = async () => {
    try {
      await apiPatch('/api/notifications', { all: true })
      toast.success('All notifications marked read')
      notifyChanged()
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not mark all read')
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${data?.unread ?? 0} unread. Clicking a notification opens the section it points to.`}
      >
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11 gap-2" onClick={markAll} disabled={loading || (data?.unread ?? 0) === 0}>
          <CheckCheck className="size-4" aria-hidden /> Mark all read
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} aria-label="Show unread only" />
          Unread only
        </label>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger aria-label="Filter by type" className="h-11 w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {types.map((t) => (
              <SelectItem key={t} value={t}>
                {t.replaceAll('_', ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading && !data ? (
        <ListSkeleton rows={5} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-5" aria-hidden />}
          title={unreadOnly || typeFilter !== 'all' ? 'Nothing matches these filters' : 'No notifications'}
          description="Scan alerts, found reports and security notices all arrive here."
        />
      ) : (
        <Reveal3D>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{list.length} notification{list.length === 1 ? '' : 's'}</CardTitle>
            </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line">
              {list.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => markOne(n.id, n.link)}
                    className="flex w-full flex-wrap items-start gap-3 py-3.5 text-left"
                  >
                    <span
                      aria-hidden
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-brand pulse-dot'}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`truncate ${n.read ? 'text-sm text-ink-soft' : 'text-sm font-semibold text-ink'}`}>
                          {n.title}
                        </span>
                        <Chip tone={TYPE_TONE[n.type] ?? 'neutral'}>{n.type.replaceAll('_', ' ')}</Chip>
                      </div>
                      <p className="mt-0.5 text-sm text-ink-soft">{n.body}</p>
                      {n.link ? <p className="mt-1 text-xs text-brand">Open {n.link.replaceAll('_', ' ')}</p> : null}
                    </div>
                    <span className="shrink-0 text-xs text-ink-soft">{fmtDateTime(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        </Reveal3D>
      )}
    </div>
  )
}
