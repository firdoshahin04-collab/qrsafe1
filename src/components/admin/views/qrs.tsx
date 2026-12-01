'use client'

import { useEffect, useMemo, useState } from 'react'
import { Ban, QrCode, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { Reveal, RevealSide, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Float3D } from '@/components/shared/scroll-3d'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { QR_STATUS_LABELS, StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiPatch, useApi } from '@/lib/use-api'
import { useAdminSession } from '../context'
import { AdminPageHeader, fmtDate, LoadError, Pager, ReasonDialog, TableSkeleton } from '../kit'

interface QrRow {
  id: string
  ref: string
  purpose: string
  name: string
  category: string
  status: string
  createdAt: string
  lastScanAt: string | null
  owner: { email: string; name: string | null; status: string }
  _count: { scans: number; cases: number }
}

interface QrsData {
  qrs: QrRow[]
  total: number
  pages: number
}

const PURPOSE_LABEL: Record<string, string> = {
  LOST_ITEM: 'Lost item',
  PERSONAL: 'Personal',
  EMERGENCY: 'Emergency',
}

export default function QrsView() {
  const { admin } = useAdminSession()
  const canOperate = admin.permissions.includes('qrs.operate')

  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [purpose, setPurpose] = useState('all')
  const [page, setPage] = useState(1)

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
    if (status !== 'all') params.set('status', status)
    if (purpose !== 'all') params.set('purpose', purpose)
    params.set('page', String(page))
    return `/api/admin/qrs?${params.toString()}`
  }, [q, status, purpose, page])

  const { data, error, loading, refresh } = useApi<QrsData>(url)

  const [disableTarget, setDisableTarget] = useState<QrRow | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function disableQr(target: QrRow, reason: string) {
    setSubmitting(true)
    try {
      await apiPatch('/api/admin/qrs', { id: target.id, action: 'disable', reason })
      toast.success(`${target.ref} disabled. The public page no longer resolves.`)
      setDisableTarget(null)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="QR Identities"
        description="Operational references and status. Private profile content is never shown here."
      />

      <RevealSide direction="left" delay={0.08} distance={48}>
      <div className="glass-chip flex flex-wrap items-center gap-2 rounded-xl p-2 sm:p-2.5">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input
            aria-label="Search QR identities"
            placeholder="Search ref or name..."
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
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="h-10 w-44" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(QR_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={purpose}
          onValueChange={(v) => {
            setPurpose(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="h-10 w-40" aria-label="Filter by purpose">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All purposes</SelectItem>
            {Object.entries(PURPOSE_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Float3D y={6} className="hidden sm:block">
          <span
            aria-hidden
            className="glass-chip neon-teal flex h-10 w-10 items-center justify-center rounded-xl text-brand"
          >
            <QrCode className="h-5 w-5" aria-hidden />
          </span>
        </Float3D>
      </div>
      </RevealSide>

      {loading && !data ? (
        <Reveal y={14}>
          <TableSkeleton rows={7} cols={6} />
        </Reveal>
      ) : error ? (
        <Reveal y={14}>
          <LoadError message={error} onRetry={refresh} />
        </Reveal>
      ) : !data || data.qrs.length === 0 ? (
        <Reveal y={14}>
          <EmptyState
            title="No QR identities found"
            description={q ? `Nothing matches "${q}".` : 'Identities created by customers will appear here.'}
          />
        </Reveal>
      ) : (
        <>
          <Reveal delay={0.12} y={20}>
          <div className="liquid-glass relative hidden overflow-hidden rounded-xl md:block">
            <FloatingOrbs count={4} className="opacity-50" />
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-4">Reference</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Scans</TableHead>
                  <TableHead>Last scan</TableHead>
                  <TableHead className="pr-4 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.qrs.map((qr) => (
                  <TableRow key={qr.id} className="h-11">
                    <TableCell className="pl-4">
                      <p className="font-mono text-[13px] font-medium text-ink">{qr.ref}</p>
                      <p className="truncate text-xs text-ink-soft">
                        {qr.name} - {qr.category.replaceAll('_', ' ').toLowerCase()}
                      </p>
                    </TableCell>
                    <TableCell className="text-[13px] text-ink-soft">
                      {PURPOSE_LABEL[qr.purpose] ?? qr.purpose}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={qr.status} />
                    </TableCell>
                    <TableCell>
                      <p className="truncate text-[13px] text-ink">{qr.owner.name || qr.owner.email}</p>
                      <p className="truncate text-xs text-ink-soft">{qr.owner.email}</p>
                    </TableCell>
                    <TableCell className="tabular-nums text-ink-soft">{qr._count.scans}</TableCell>
                    <TableCell className="text-xs text-ink-soft">{fmtDate(qr.lastScanAt)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      {canOperate && qr.status !== 'REVOKED' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDisableTarget(qr)}
                        >
                          <Ban className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Disable
                        </Button>
                      ) : (
                        <span className="text-xs text-ink-soft">{qr.status === 'REVOKED' ? 'Revoked' : '-'}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          </Reveal>

          <Stagger className="space-y-2.5 md:hidden">
            {data.qrs.map((qr) => (
              <StaggerItem key={qr.id}>
                <div className="glass-hover rounded-xl border border-line bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-medium text-ink">{qr.ref}</p>
                    <p className="truncate text-xs text-ink-soft">{qr.name}</p>
                  </div>
                  <StatusBadge status={qr.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                  <span>{PURPOSE_LABEL[qr.purpose] ?? qr.purpose}</span>
                  <span>{qr.category.replaceAll('_', ' ').toLowerCase()}</span>
                  <span>{qr._count.scans} scans</span>
                  <span>{qr.owner.email}</span>
                </div>
                {canOperate && qr.status !== 'REVOKED' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 h-9 w-full border-red-200 text-red-600 hover:bg-red-50"
                    onClick={() => setDisableTarget(qr)}
                  >
                    <Ban className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Disable identity
                  </Button>
                ) : null}
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <Reveal delay={0.18} y={10}>
            <Pager page={page} pages={data.pages} total={data.total} onChange={setPage} />
          </Reveal>
        </>
      )}

      <ReasonDialog
        open={!!disableTarget}
        onOpenChange={(open) => {
          if (!open) setDisableTarget(null)
        }}
        title={`Disable ${disableTarget?.ref ?? ''}?`}
        description="This immediately revokes the identity for everyone who scans it. Provide a detailed justification - it is stored in the audit trail."
        minChars={10}
        confirmLabel="Disable identity"
        submitting={submitting}
        onConfirm={(reason) => {
          if (disableTarget) disableQr(disableTarget, reason)
        }}
      />
    </div>
  )
}
