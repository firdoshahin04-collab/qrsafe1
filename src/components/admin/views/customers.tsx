'use client'

import { useEffect, useMemo, useState } from 'react'
import { Lock, MailCheck, Search, ShieldOff, ShieldPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { Reveal, RevealSide, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Float3D } from '@/components/shared/scroll-3d'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { Badge } from '@/components/ui/badge'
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
import { useApi, apiPatch } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, fmtDate, LoadError, Pager, ReasonDialog, TableSkeleton } from '../kit'

interface CustomerRow {
  id: string
  email: string
  name: string | null
  phone: string | null
  status: string
  emailVerified: boolean
  createdAt: string
  _count: { qrs: number; orders: number; tickets: number }
}

interface CustomersData {
  customers: CustomerRow[]
  total: number
  pages: number
}

export default function CustomersView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('customers.manage')

  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)

  // Debounce the search box into the actual query.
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
    params.set('page', String(page))
    return `/api/admin/customers?${params.toString()}`
  }, [q, status, page])

  const { data, error, loading, refresh } = useApi<CustomersData>(url)

  const [reasonOpen, setReasonOpen] = useState<{ target: CustomerRow; action: 'suspend' | 'unsuspend' } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function applyStatusChange(target: CustomerRow, action: 'suspend' | 'unsuspend', reason: string) {
    setSubmitting(true)
    try {
      await apiPatch('/api/admin/customers', { id: target.id, action, reason })
      toast.success(action === 'suspend' ? `${target.email} suspended` : `${target.email} reactivated`)
      setReasonOpen(null)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setSubmitting(false)
    }
  }

  function statusChip(s: string) {
    return (
      <Badge
        variant="outline"
        className={cn(
          s === 'ACTIVE' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-600'
        )}
      >
        {s === 'ACTIVE' ? 'Active' : 'Suspended'}
      </Badge>
    )
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Customers"
        description="Account status and operational activity for registered users."
      />

      <Reveal delay={0.05} y={12}>
      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-mint/50 px-4 py-3 text-[13px] text-ink">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-strong" aria-hidden />
        <p>
          Operational data only - private emergency and medical profiles are never accessible here.
        </p>
      </div>
      </Reveal>

      <RevealSide direction="left" delay={0.1} distance={48}>
      <div className="glass-chip flex flex-wrap items-center gap-2 rounded-xl p-2 sm:p-2.5">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input
            aria-label="Search customers"
            placeholder="Search email or name..."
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
          <SelectTrigger className="h-10 w-40" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="SUSPENDED">Suspended</SelectItem>
          </SelectContent>
        </Select>
        <Float3D y={6} className="hidden sm:block">
          <span
            aria-hidden
            className="glass-chip neon-teal flex h-10 w-10 items-center justify-center rounded-xl text-brand"
          >
            <ShieldPlus className="h-5 w-5" aria-hidden />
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
      ) : !data || data.customers.length === 0 ? (
        <Reveal y={14}>
          <EmptyState
            title="No customers found"
            description={q ? `Nothing matches "${q}". Try a different search.` : 'Customer accounts will appear here as people register.'}
          />
        </Reveal>
      ) : (
        <>
          {/* Desktop table */}
          <Reveal delay={0.15} y={20}>
          <div className="liquid-glass relative hidden overflow-hidden rounded-xl md:block">
            <FloatingOrbs count={4} className="opacity-50" />
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-4">Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>QRs</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead>Tickets</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.customers.map((c) => (
                  <TableRow key={c.id} className="h-11">
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-ink">
                          {(c.name || c.email).slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate text-[13px] font-medium text-ink">
                            {c.name || '(no name)'}
                            {c.emailVerified ? (
                              <MailCheck className="h-3.5 w-3.5 shrink-0 text-good" aria-label="Email verified" />
                            ) : (
                              <span className="rounded bg-muted px-1 py-0.5 text-[10px] text-ink-soft">unverified</span>
                            )}
                          </p>
                          <p className="truncate text-xs text-ink-soft">{c.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{statusChip(c.status)}</TableCell>
                    <TableCell className="tabular-nums text-ink-soft">{c._count.qrs}</TableCell>
                    <TableCell className="tabular-nums text-ink-soft">{c._count.orders}</TableCell>
                    <TableCell className="tabular-nums text-ink-soft">{c._count.tickets}</TableCell>
                    <TableCell className="text-xs text-ink-soft">{fmtDate(c.createdAt)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      {canManage ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className={cn(
                            'h-8',
                            c.status === 'ACTIVE'
                              ? 'text-red-600 hover:bg-red-50 hover:text-red-700'
                              : 'text-emerald-700 hover:bg-emerald-50'
                          )}
                          onClick={() =>
                            setReasonOpen({ target: c, action: c.status === 'ACTIVE' ? 'suspend' : 'unsuspend' })
                          }
                        >
                          {c.status === 'ACTIVE' ? (
                            <>
                              <ShieldOff className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Suspend
                            </>
                          ) : (
                            <>
                              <ShieldPlus className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Unsuspend
                            </>
                          )}
                        </Button>
                      ) : (
                        <span className="text-xs text-ink-soft">Read only</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          </Reveal>

          {/* Mobile cards */}
          <Stagger className="space-y-2.5 md:hidden">
            {data.customers.map((c) => (
              <StaggerItem key={c.id}>
                <div className="glass-hover rounded-xl border border-line bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{c.name || '(no name)'}</p>
                    <p className="truncate text-xs text-ink-soft">{c.email}</p>
                  </div>
                  {statusChip(c.status)}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                  <span>{c._count.qrs} QRs</span>
                  <span>{c._count.orders} orders</span>
                  <span>{c._count.tickets} tickets</span>
                  <span>Joined {fmtDate(c.createdAt)}</span>
                </div>
                {canManage ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 h-9 w-full"
                    onClick={() =>
                      setReasonOpen({ target: c, action: c.status === 'ACTIVE' ? 'suspend' : 'unsuspend' })
                    }
                  >
                    {c.status === 'ACTIVE' ? 'Suspend account' : 'Unsuspend account'}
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
        open={!!reasonOpen}
        onOpenChange={(open) => {
          if (!open) setReasonOpen(null)
        }}
        title={reasonOpen?.action === 'suspend' ? 'Suspend customer account' : 'Reactivate customer account'}
        description={
          reasonOpen?.action === 'suspend'
            ? `Suspension immediately revokes ${reasonOpen.target.email}'s sessions. The customer will not be able to sign in.`
            : `Reactivating ${reasonOpen?.target.email ?? ''} restores normal access.`
        }
        minChars={3}
        confirmLabel={reasonOpen?.action === 'suspend' ? 'Suspend account' : 'Reactivate'}
        submitting={submitting}
        onConfirm={(reason) => {
          if (reasonOpen) applyStatusChange(reasonOpen.target, reasonOpen.action, reason)
        }}
      />
    </div>
  )
}
