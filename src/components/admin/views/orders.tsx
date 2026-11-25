'use client'

import { useEffect, useMemo, useState } from 'react'
import { IndianRupee, Loader2, Package, Search, Undo2, X } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { apiPatch, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, ConfirmDialog, fmtDate, fmtINR, LoadError, Pager, TableSkeleton } from '../kit'

interface OrderItemRow {
  id: string
  name: string
  qty: number
  price: number
}

interface OrderRow {
  id: string
  ref: string
  email: string
  total: number
  subtotal?: number
  discount?: number
  status: string
  paymentStatus: string
  paymentMethod: string
  paymentRef: string | null
  notes: string | null
  shipping?: string
  createdAt: string
  items: OrderItemRow[]
}

interface OrdersData {
  orders: OrderRow[]
  total: number
  pages: number
}

interface ShippingInfo {
  name?: string
  phone?: string
  line1?: string
  line2?: string
  city?: string
  state?: string
  pincode?: string
}

const ORDER_FLOW = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'] as const

const ORDER_STATUS_TONE: Record<string, string> = {
  PLACED: 'text-ink-soft',
  CONFIRMED: 'text-cyan-700',
  PACKED: 'text-ink',
  SHIPPED: 'text-brand-strong',
  DELIVERED: 'text-emerald-700',
  CANCELLED: 'text-red-600',
}

const PAYMENT_TONE: Record<string, string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  REFUNDED: 'border-slate-200 bg-slate-100 text-slate-600',
  FAILED: 'border-red-200 bg-red-50 text-red-600',
}

function parseShipping(raw?: string): ShippingInfo | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as ShippingInfo
    return typeof parsed === 'object' && parsed !== null ? parsed : null
  } catch {
    return null
  }
}

function statusChip(status: string) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', ORDER_STATUS_TONE[status] ?? 'text-ink-soft')}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  )
}

function paymentChip(ps: string) {
  return (
    <Badge variant="outline" className={cn('text-[11px]', PAYMENT_TONE[ps] ?? 'border-line bg-secondary text-ink-soft')}>
      {ps.charAt(0) + ps.slice(1).toLowerCase()}
    </Badge>
  )
}

export default function OrdersView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('orders.manage')
  const canSetPayment = admin.permissions.includes('payments.manage')
  const canRefund = admin.permissions.includes('refunds.process')

  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [payment, setPayment] = useState('all')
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
    if (payment !== 'all') params.set('payment', payment)
    params.set('page', String(page))
    return `/api/admin/orders?${params.toString()}`
  }, [q, status, payment, page])

  const { data, error, loading, refresh } = useApi<OrdersData>(url)

  const [selected, setSelected] = useState<OrderRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [paymentRef, setPaymentRef] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [note, setNote] = useState('')
  const [cancelConfirm, setCancelConfirm] = useState(false)

  function openOrder(o: OrderRow) {
    setSelected(o)
    setPaymentRef(o.paymentRef ?? '')
    setRefundAmount(String(o.total / 100))
    setNote(o.notes ?? '')
  }

  async function patchOrder(payload: Record<string, unknown>, successMessage: string) {
    if (!selected) return
    setBusy(true)
    try {
      const result = await apiPatch<{ order: OrderRow }>('/api/admin/orders', payload)
      if (result?.order) setSelected(result.order)
      toast.success(successMessage)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const shipping = selected ? parseShipping(selected.shipping) : null
  const currentIndex = selected ? ORDER_FLOW.indexOf(selected.status as (typeof ORDER_FLOW)[number]) : -1
  const nextStatus = currentIndex >= 0 && currentIndex < ORDER_FLOW.length - 1 ? ORDER_FLOW[currentIndex + 1] : null

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Orders" description="Fulfilment pipeline and payment coordination." />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input
            aria-label="Search orders"
            placeholder="Search ref or email..."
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
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1) }}>
          <SelectTrigger className="h-10 w-40" aria-label="Filter by order status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {[...ORDER_FLOW, 'CANCELLED'].map((s) => (
              <SelectItem key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={payment} onValueChange={(v) => { setPayment(v); setPage(1) }}>
          <SelectTrigger className="h-10 w-44" aria-label="Filter by payment status">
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

      {loading && !data ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : !data || data.orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" aria-hidden />}
          title="No orders found"
          description={q ? `Nothing matches "${q}".` : 'Orders placed in the store will appear here.'}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-4">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="pr-4">Placed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.orders.map((o) => (
                  <TableRow
                    key={o.id}
                    className="h-11 cursor-pointer"
                    onClick={() => openOrder(o)}
                  >
                    <TableCell className="pl-4">
                      <p className="font-mono text-[13px] font-medium text-ink">{o.ref}</p>
                      <p className="text-xs text-ink-soft">{o.items.length} item{o.items.length === 1 ? '' : 's'}</p>
                    </TableCell>
                    <TableCell className="max-w-40 truncate text-[13px] text-ink">{o.email}</TableCell>
                    <TableCell className="text-[13px] font-medium tabular-nums text-ink">{fmtINR(o.total)}</TableCell>
                    <TableCell>{statusChip(o.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {paymentChip(o.paymentStatus)}
                        <span className="text-xs text-ink-soft">{o.paymentMethod.replaceAll('_', ' ')}</span>
                      </div>
                    </TableCell>
                    <TableCell className="pr-4 text-xs text-ink-soft">{fmtDate(o.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-2.5 md:hidden">
            {data.orders.map((o) => (
              <button
                key={o.id}
                onClick={() => openOrder(o)}
                className="w-full rounded-xl border border-line bg-card p-4 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-medium text-ink">{o.ref}</p>
                    <p className="truncate text-xs text-ink-soft">{o.email}</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-ink">{fmtINR(o.total)}</p>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {statusChip(o.status)}
                  {paymentChip(o.paymentStatus)}
                  <span className="text-xs text-ink-soft">{fmtDate(o.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>

          <Pager page={page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}

      {/* Order detail sheet */}
      <Sheet open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md thin-scroll">
          {selected ? (
            <div className="space-y-6 py-2">
              <SheetHeader className="pb-0">
                <SheetTitle className="font-display font-mono text-lg">{selected.ref}</SheetTitle>
                <SheetDescription>
                  {selected.email} - placed {fmtDate(selected.createdAt)}
                </SheetDescription>
              </SheetHeader>

              {/* Items */}
              <section aria-label="Items">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Items</h3>
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {selected.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] text-ink">{item.name}</p>
                        <p className="text-xs text-ink-soft">Qty {item.qty}</p>
                      </div>
                      <p className="text-[13px] font-medium tabular-nums text-ink">{fmtINR(item.price * item.qty)}</p>
                    </li>
                  ))}
                  <li className="flex items-center justify-between bg-muted/40 px-3.5 py-2.5">
                    <span className="text-[13px] font-medium text-ink">Total</span>
                    <span className="text-[13px] font-semibold tabular-nums text-ink">{fmtINR(selected.total)}</span>
                  </li>
                </ul>
              </section>

              {/* Shipping */}
              <section aria-label="Shipping address">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Shipping</h3>
                {shipping ? (
                  <div className="rounded-xl border border-line px-3.5 py-3 text-[13px] leading-relaxed text-ink">
                    {shipping.name ? <p className="font-medium">{shipping.name}</p> : null}
                    {shipping.phone ? <p className="text-ink-soft">{shipping.phone}</p> : null}
                    <p>{[shipping.line1, shipping.line2].filter(Boolean).join(', ')}</p>
                    <p className="text-ink-soft">
                      {[shipping.city, shipping.state, shipping.pincode].filter(Boolean).join(' - ')}
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed px-3.5 py-3 text-[13px] text-ink-soft">
                    Shipping details unavailable.
                  </p>
                )}
              </section>

              {/* Fulfilment stepper */}
              <section aria-label="Fulfilment">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Fulfilment</h3>
                {selected.status === 'CANCELLED' ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                    This order was cancelled.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <ol className="flex items-center">
                      {ORDER_FLOW.map((s, i) => (
                        <li key={s} className="flex flex-1 items-center last:flex-none">
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className={cn(
                                'flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold',
                                i <= currentIndex ? 'bg-brand text-white' : 'bg-secondary text-ink-soft'
                              )}
                              aria-current={selected.status === s ? 'step' : undefined}
                            >
                              {i + 1}
                            </span>
                            <span className={cn('text-[10px] font-medium', i <= currentIndex ? 'text-ink' : 'text-ink-soft')}>
                              {s.charAt(0) + s.slice(1).toLowerCase()}
                            </span>
                          </div>
                          {i < ORDER_FLOW.length - 1 ? (
                            <span className={cn('mx-1 mb-4 h-0.5 flex-1', i < currentIndex ? 'bg-brand' : 'bg-secondary')} aria-hidden />
                          ) : null}
                        </li>
                      ))}
                    </ol>
                    {canManage ? (
                      <div className="flex flex-wrap gap-2">
                        {nextStatus ? (
                          <Button
                            size="sm"
                            className="h-9"
                            disabled={busy}
                            onClick={() => patchOrder({ id: selected.id, action: 'set_status', status: nextStatus }, `Order marked ${nextStatus.toLowerCase()}`)}
                          >
                            {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                            Advance to {nextStatus.charAt(0) + nextStatus.slice(1).toLowerCase()}
                          </Button>
                        ) : (
                          <p className="text-[13px] text-emerald-700">Delivered - nothing further to do.</p>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9 border-red-200 text-red-600 hover:bg-red-50"
                          disabled={busy}
                          onClick={() => setCancelConfirm(true)}
                        >
                          Cancel order
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-ink-soft">Status updates require the Order Manager role.</p>
                    )}
                  </div>
                )}
              </section>

              {/* Payment actions */}
              <section aria-label="Payment">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Payment</h3>
                <div className="space-y-3 rounded-xl border border-line p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-ink">Status</span>
                    {paymentChip(selected.paymentStatus)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-ink">Method</span>
                    <span className="text-[13px] text-ink-soft">{selected.paymentMethod.replaceAll('_', ' ')}</span>
                  </div>
                  {selected.paymentRef ? (
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] text-ink">Reference</span>
                      <span className="font-mono text-xs text-ink-soft">{selected.paymentRef}</span>
                    </div>
                  ) : null}

                  {canSetPayment && selected.paymentStatus !== 'PAID' && selected.paymentStatus !== 'REFUNDED' ? (
                    <div className="space-y-2 border-t border-line pt-3">
                      <Label htmlFor="pay-ref" className="text-xs">Payment reference (UPI / txn id)</Label>
                      <div className="flex gap-2">
                        <Input
                          id="pay-ref"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          placeholder="e.g. UPI-4821..."
                          className="h-9"
                        />
                        <Button
                          size="sm"
                          className="h-9 shrink-0"
                          disabled={busy}
                          onClick={() =>
                            patchOrder(
                              { id: selected.id, action: 'set_payment', paymentStatus: 'PAID', paymentRef: paymentRef.trim() || undefined },
                              'Payment marked as received'
                            )
                          }
                        >
                          <IndianRupee className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Mark paid
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {canRefund && selected.paymentStatus === 'PAID' ? (
                    <div className="space-y-2 border-t border-line pt-3">
                      <Label htmlFor="refund-amount" className="text-xs">Refund amount (INR)</Label>
                      <div className="flex gap-2">
                        <Input
                          id="refund-amount"
                          inputMode="decimal"
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          className="h-9"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9 shrink-0 border-warn/50 text-orange-700 hover:bg-orange-50"
                          disabled={busy}
                          onClick={() => {
                            const rupees = Number(refundAmount)
                            if (!Number.isFinite(rupees) || rupees <= 0) {
                              toast.error('Enter a valid refund amount')
                              return
                            }
                            patchOrder(
                              { id: selected.id, action: 'refund', refundAmount: Math.round(rupees * 100) },
                              'Refund recorded'
                            )
                          }}
                        >
                          <Undo2 className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Refund
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {!canSetPayment || !canRefund ? (
                    <p className="text-xs text-ink-soft">
                      Payment and refund actions require the Finance Manager or Super Admin role.
                    </p>
                  ) : null}
                </div>
              </section>

              {/* Internal note */}
              <section aria-label="Internal note">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Internal note</h3>
                <Textarea
                  aria-label="Internal note"
                  placeholder="Operational notes for staff (never shown to the customer)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="min-h-20"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 h-9"
                  disabled={busy || note.trim() === (selected.notes ?? '')}
                  onClick={() => patchOrder({ id: selected.id, action: 'note', note: note.trim() }, 'Note saved')}
                >
                  Save note
                </Button>
              </section>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={cancelConfirm}
        onOpenChange={setCancelConfirm}
        title="Cancel this order?"
        description="Cancelled orders stop the fulfilment pipeline. The customer is notified. Paid orders must be refunded first."
        confirmLabel="Cancel order"
        destructive
        onConfirm={() => {
          if (selected) patchOrder({ id: selected.id, action: 'set_status', status: 'CANCELLED' }, 'Order cancelled')
        }}
      />
    </div>
  )
}
