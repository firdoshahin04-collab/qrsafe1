'use client'

import { useMemo, useState } from 'react'
import { IndianRupee, Loader2, Undo2, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { MetricCard } from '@/components/shared/metric-card'
import { Reveal, RevealSide, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiPatch, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, fmtDate, fmtINR, LoadError, Pager, TableSkeleton } from '../kit'

interface LedgerOrder {
  id: string
  ref: string
  email: string
  total: number
  status: string
  paymentStatus: string
  paymentMethod: string
  paymentRef: string | null
  createdAt: string
  updatedAt: string
}

interface PaymentsData {
  orders: LedgerOrder[]
  total: number
  pages: number
  summary: { collected: number; refunded: number }
}

const PAYMENT_TONE: Record<string, string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  REFUNDED: 'border-slate-200 bg-slate-100 text-slate-600',
  FAILED: 'border-red-200 bg-red-50 text-red-600',
}

type ActionKind = 'mark_paid' | 'refund'

export default function PaymentsView() {
  const { admin } = useAdminSession()
  const canSetPayment = admin.permissions.includes('payments.manage')
  const canRefund = admin.permissions.includes('refunds.process')

  const [payment, setPayment] = useState('all')
  const [page, setPage] = useState(1)

  const url = useMemo(() => {
    const params = new URLSearchParams()
    if (payment !== 'all') params.set('payment', payment)
    params.set('page', String(page))
    return `/api/admin/payments?${params.toString()}`
  }, [payment, page])

  const { data, error, loading, refresh } = useApi<PaymentsData>(url)

  const [action, setAction] = useState<{ kind: ActionKind; order: LedgerOrder } | null>(null)
  const [paymentRef, setPaymentRef] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [busy, setBusy] = useState(false)

  function openAction(kind: ActionKind, order: LedgerOrder) {
    setPaymentRef(order.paymentRef ?? '')
    setRefundAmount(String(order.total / 100))
    setAction({ kind, order })
  }

  async function submit() {
    if (!action) return
    setBusy(true)
    try {
      if (action.kind === 'mark_paid') {
        await apiPatch('/api/admin/orders', {
          id: action.order.id,
          action: 'set_payment',
          paymentStatus: 'PAID',
          paymentRef: paymentRef.trim() || undefined,
        })
        toast.success(`${action.order.ref} marked as paid`)
      } else {
        const rupees = Number(refundAmount)
        if (!Number.isFinite(rupees) || rupees <= 0) {
          toast.error('Enter a valid refund amount')
          setBusy(false)
          return
        }
        await apiPatch('/api/admin/orders', {
          id: action.order.id,
          action: 'refund',
          refundAmount: Math.round(rupees * 100),
        })
        toast.success(`Refund recorded for ${action.order.ref}`)
      }
      setAction(null)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Payments"
        description="Ledger of collected and refunded amounts. Manual UPI reconciliation."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <MetricCard
          label="Collected"
          value={fmtINR(data?.summary.collected ?? 0)}
          icon={<Wallet className="h-4 w-4" aria-hidden />}
          tone="good"
          loading={loading && !data}
          hint="Current page, PAID orders"
        />
        <MetricCard
          label="Refunded"
          value={fmtINR(data?.summary.refunded ?? 0)}
          icon={<Undo2 className="h-4 w-4" aria-hidden />}
          tone="warn"
          loading={loading && !data}
          hint="Current page, REFUNDED orders"
        />
        <MetricCard
          label="Ledger entries"
          value={data?.total ?? 0}
          tone="default"
          loading={loading && !data}
          hint="Matching current filter"
        />
      </div>

      <RevealSide direction="left" delay={0.08} distance={48}>
      <div className="glass-chip flex w-fit items-center gap-2 rounded-xl p-2 sm:p-2.5">
        <Select value={payment} onValueChange={(v) => { setPayment(v); setPage(1) }}>
          <SelectTrigger className="h-10 w-44" aria-label="Filter ledger by payment status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All payments</SelectItem>
            {['PENDING', 'PAID', 'REFUNDED', 'FAILED'].map((s) => (
              <SelectItem key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      </RevealSide>

      {loading && !data ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : !data || data.orders.length === 0 ? (
        <EmptyState
          title="No payment entries"
          description="Orders with a payment status will be listed here."
        />
      ) : (
        <>
          <Reveal delay={0.12} y={18}>
          <div className="liquid-glass hidden overflow-hidden rounded-xl md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-4">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="pr-4 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.orders.map((o) => (
                  <TableRow key={o.id} className="h-11">
                    <TableCell className="pl-4">
                      <p className="font-mono text-[13px] font-medium text-ink">{o.ref}</p>
                      <p className="text-xs text-ink-soft">{fmtDate(o.createdAt)}</p>
                    </TableCell>
                    <TableCell className="max-w-40 truncate text-[13px] text-ink">{o.email}</TableCell>
                    <TableCell>
                      <p className="text-[13px] font-medium tabular-nums text-ink">{fmtINR(o.total)}</p>
                      <Badge variant="outline" className={cn('mt-0.5 text-[10px]', PAYMENT_TONE[o.paymentStatus] ?? 'border-line')}>
                        {o.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[13px] text-ink-soft">{o.paymentMethod.replaceAll('_', ' ')}</TableCell>
                    <TableCell className="max-w-36 truncate font-mono text-xs text-ink-soft">
                      {o.paymentRef ?? '-'}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {o.paymentStatus === 'PAID' ? (
                        canRefund ? (
                          <Button variant="ghost" size="sm" className="h-8 text-orange-700 hover:bg-orange-50" onClick={() => openAction('refund', o)}>
                            <Undo2 className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Refund
                          </Button>
                        ) : (
                          <span className="text-xs text-ink-soft">Finance role required</span>
                        )
                      ) : o.paymentStatus === 'PENDING' || o.paymentStatus === 'FAILED' ? (
                        canSetPayment ? (
                          <Button variant="ghost" size="sm" className="h-8 text-emerald-700 hover:bg-emerald-50" onClick={() => openAction('mark_paid', o)}>
                            <IndianRupee className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Mark paid
                          </Button>
                        ) : (
                          <span className="text-xs text-ink-soft">Finance role required</span>
                        )
                      ) : (
                        <span className="text-xs text-ink-soft">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          </Reveal>

          <Reveal delay={0.12} y={18}>
          <Stagger className="space-y-2.5 md:hidden">
            {data.orders.map((o) => (
              <StaggerItem key={o.id}>
              <div className="glass-hover rounded-xl border border-line bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-medium text-ink">{o.ref}</p>
                    <p className="truncate text-xs text-ink-soft">{o.email}</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-ink">{fmtINR(o.total)}</p>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                  <Badge variant="outline" className={cn('text-[10px]', PAYMENT_TONE[o.paymentStatus] ?? 'border-line')}>
                    {o.paymentStatus}
                  </Badge>
                  <span>{o.paymentMethod.replaceAll('_', ' ')}</span>
                  <span>{fmtDate(o.createdAt)}</span>
                </div>
                {o.paymentStatus === 'PAID' && canRefund ? (
                  <Button variant="outline" size="sm" className="mt-3 h-9 w-full text-orange-700" onClick={() => openAction('refund', o)}>
                    <Undo2 className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Process refund
                  </Button>
                ) : (o.paymentStatus === 'PENDING' || o.paymentStatus === 'FAILED') && canSetPayment ? (
                  <Button variant="outline" size="sm" className="mt-3 h-9 w-full text-emerald-700" onClick={() => openAction('mark_paid', o)}>
                    <IndianRupee className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Mark paid
                  </Button>
                ) : null}
              </div>
              </StaggerItem>
            ))}
          </Stagger>
          </Reveal>

          <Pager page={page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}

      <Dialog open={!!action} onOpenChange={(open) => { if (!busy && !open) setAction(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {action?.kind === 'mark_paid' ? `Mark ${action.order.ref} as paid` : `Refund ${action?.order.ref ?? ''}`}
            </DialogTitle>
            <DialogDescription>
              {action?.kind === 'mark_paid'
                ? 'Record the UPI or bank reference for reconciliation. The customer is notified.'
                : 'Refunds cancel the order and mark the payment as refunded. This is audited.'}
            </DialogDescription>
          </DialogHeader>
          {action?.kind === 'mark_paid' ? (
            <div className="space-y-1.5">
              <Label htmlFor="ledger-pay-ref">Payment reference</Label>
              <Input
                id="ledger-pay-ref"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="UPI / txn reference"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="ledger-refund-amount">Amount (INR)</Label>
              <Input
                id="ledger-refund-amount"
                inputMode="decimal"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={busy} className="liquid-btn liquid-btn-ghost" onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={busy}
              className={cn(
                action?.kind === 'refund'
                  ? 'bg-warn text-ink hover:bg-warn/90'
                  : 'liquid-btn liquid-btn-primary'
              )}
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              {action?.kind === 'mark_paid' ? 'Confirm payment' : 'Confirm refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
