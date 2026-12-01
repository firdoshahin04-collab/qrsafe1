'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import { ChevronDown, History, Search, ShieldCheck, ShieldX, X } from 'lucide-react'
import { EmptyState } from '@/components/shared/empty-state'
import { Reveal, RevealSide } from '@/components/shared/reveal'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { AdminPageHeader, fmtDate, LoadError, Pager, TableSkeleton } from '../kit'

interface AuditLog {
  id: string
  action: string
  actorName: string
  actorRole: string
  target: string | null
  detail: string | null
  result: string
  hash: string | null
  createdAt: string
}

interface AuditData {
  logs: AuditLog[]
  total: number
  pages: number
  chain: { ok: boolean; checked: number }
  actions: string[]
}

function ResultBadge({ result }: { result: string }) {
  const tone =
    result === 'SUCCESS'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : result === 'DENIED'
        ? 'border-red-200 bg-red-50 text-red-600'
        : 'border-line bg-secondary text-ink-soft'
  return (
    <Badge variant="outline" className={cn('text-[10px]', tone)}>
      {result}
    </Badge>
  )
}

export default function AuditLogsView() {
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [action, setAction] = useState('all')
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  const url = useMemo(() => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (action !== 'all') params.set('action', action)
    params.set('page', String(page))
    return `/api/admin/audit-logs?${params.toString()}`
  }, [q, action, page])

  const { data, error, loading, refresh } = useApi<AuditData>(url)

  function detailJson(detail: string | null): string {
    if (!detail) return '-'
    try {
      return JSON.stringify(JSON.parse(detail), null, 2)
    } catch {
      return detail
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Audit Logs"
        description="Every administrator action, hash-chained for tamper evidence."
      />

      {data ? (
        <Reveal delay={0.05} y={12}>
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl border px-4 py-3 text-[13px]',
            data.chain.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          )}
        >
          {data.chain.ok ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
          ) : (
            <ShieldX className="h-4 w-4 shrink-0 text-red-500" aria-hidden />
          )}
          <span>
            {data.chain.ok ? 'Chain integrity verified' : 'Chain integrity broken - investigate immediately'} across{' '}
            {data.chain.checked} entries.
          </span>
        </div>
        </Reveal>
      ) : null}

      <RevealSide direction="left" delay={0.1} distance={48}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input
            aria-label="Search audit logs"
            placeholder="Search actor, target, action..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9 pr-8"
          />
          {search ? (
            <button
              aria-label="Clear search"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-soft hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}
        </div>
        <Select value={action} onValueChange={(v) => { setAction(v); setPage(1) }}>
          <SelectTrigger className="h-10 w-56" aria-label="Filter by action">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {(data?.actions ?? []).map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      </RevealSide>

      {loading && !data ? (
        <TableSkeleton rows={8} cols={6} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : !data || data.logs.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" aria-hidden />}
          title="No audit entries"
          description={q || action !== 'all' ? 'Nothing matches the current filters.' : 'Administrative actions will be recorded here.'}
        />
      ) : (
        <>
          <Reveal delay={0.15} y={18}>
          <div className="overflow-hidden rounded-xl border border-line bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-8 pl-4" aria-label="Expand" />
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead className="pr-4">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.logs.map((log) => (
                  <Fragment key={log.id}>
                    <TableRow
                      className="h-11 cursor-pointer"
                      onClick={() => setExpandedId((cur) => (cur === log.id ? null : log.id))}
                    >
                      <TableCell className="pl-4">
                        <ChevronDown
                          className={cn('h-3.5 w-3.5 text-ink-soft transition-transform', expandedId === log.id && 'rotate-180')}
                          aria-hidden
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium text-ink">{log.action}</TableCell>
                      <TableCell>
                        <p className="text-[13px] text-ink">{log.actorName}</p>
                        <p className="text-[11px] text-ink-soft">{log.actorRole.replaceAll('_', ' ')}</p>
                      </TableCell>
                      <TableCell className="max-w-40 truncate text-[13px] text-ink-soft">{log.target ?? '-'}</TableCell>
                      <TableCell>
                        <ResultBadge result={log.result} />
                      </TableCell>
                      <TableCell className="pr-4 text-xs text-ink-soft">{fmtDate(log.createdAt)}</TableCell>
                    </TableRow>
                    {expandedId === log.id ? (
                      <TableRow className="hover:bg-muted/50">
                        <TableCell colSpan={6} className="bg-muted/30 px-4 py-3">
                          <div className="space-y-2">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">Detail</p>
                              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded-lg border border-line bg-card p-3 font-mono text-[11px] leading-relaxed text-ink thin-scroll">
                                {detailJson(log.detail)}
                              </pre>
                            </div>
                            <p className="font-mono text-[10px] text-ink-soft">
                              hash: {log.hash ? `${log.hash.slice(0, 24)}...` : '-'}
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
          </Reveal>
          <Pager page={page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  )
}
