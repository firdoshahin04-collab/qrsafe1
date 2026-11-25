'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Chip,
  ORDER_STATUS_TONE,
  PAYMENT_STATUS_TONE,
  ErrorPanel,
  ListSkeleton,
  PageHeader,
  fmtDateTime,
  showErr,
} from '../ui'
import { LifeBuoy, ReceiptText } from 'lucide-react'

interface OrdersPayload {
  orders: Array<{
    id: string
    ref: string
    status: string
    paymentStatus: string
    paymentMethod: string | null
    total: number
    createdAt: string
    items: Array<{ id: string; name: string; qty: number; price: number }>
  }>
}

function money(v: number): string {
  return `Rs ${v.toLocaleString('en-IN')}`
}

export default function OrdersView() {
  const { data, error, loading, refresh } = useApi<OrdersPayload>('/api/orders')
  const [refundTarget, setRefundTarget] = useState<OrdersPayload['orders'][number] | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const requestRefund = async () => {
    if (!refundTarget) return
    if (message.trim().length < 5) {
      toast.error('Tell us briefly why you want a refund (at least 5 characters)')
      return
    }
    setBusy(true)
    try {
      await apiPost('/api/support', {
        subject: `Refund request for ${refundTarget.ref}`,
        message: message.trim(),
        category: 'BILLING',
      })
      toast.success('Refund request filed as a billing ticket - support will reply shortly')
      setRefundTarget(null)
      setMessage('')
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const orders = data?.orders ?? []

  return (
    <div>
      <PageHeader title="Orders" description="QR card packs and replacements you have ordered.">
        <Button variant="outline" className="h-11" onClick={refresh}>
          Refresh
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={3} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="size-5" aria-hidden />}
          title="No orders yet"
          description="When you order physical QR cards from the storefront, they appear here with delivery and payment status."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Card key={o.id} className="card-lift">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">
                    Order <span className="font-mono">{o.ref}</span>
                  </CardTitle>
                  <Chip tone={ORDER_STATUS_TONE[o.status] ?? 'neutral'}>{o.status}</Chip>
                  <Chip tone={PAYMENT_STATUS_TONE[o.paymentStatus] ?? 'neutral'}>Payment: {o.paymentStatus}</Chip>
                  {o.paymentMethod ? <Chip tone="neutral">{o.paymentMethod}</Chip> : null}
                  <span className="ml-auto text-xs text-ink-soft">{fmtDateTime(o.createdAt)}</span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-line">
                  {o.items.map((it) => (
                    <li key={it.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="text-ink">
                        {it.name} <span className="text-ink-soft">x {it.qty}</span>
                      </span>
                      <span className="tabular-nums text-ink-soft">{money(it.price * it.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
                  <p className="text-sm font-semibold text-ink">Total: {money(o.total)}</p>
                  <Button
                    variant="outline"
                    className="h-11 gap-2 text-xs"
                    onClick={() => setRefundTarget(o)}
                  >
                    <LifeBuoy className="size-4" aria-hidden /> Request refund
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Refund dialog */}
      <Dialog open={!!refundTarget} onOpenChange={(v) => !v && setRefundTarget(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Refund request - {refundTarget?.ref}</DialogTitle>
            <DialogDescription>
              This files a billing support ticket with your order attached. No money moves until support reviews it.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what went wrong with this order..."
            rows={4}
            maxLength={2000}
            aria-label="Refund reason"
          />
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setRefundTarget(null)} disabled={busy}>
              Cancel
            </Button>
            <Button className="h-11" onClick={requestRefund} disabled={busy}>
              {busy ? 'Filing...' : 'File refund request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
