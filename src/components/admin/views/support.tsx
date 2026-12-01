'use client'

import { useMemo, useState } from 'react'
import { ArrowLeft, LifeBuoy, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { Reveal3D, RevealSide } from '@/components/shared/reveal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { apiPatch, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, fmtDate, LoadError, TableSkeleton } from '../kit'

interface TicketMessageRow {
  id: string
  senderType: string
  senderName: string | null
  content: string
  createdAt: string
}

interface Ticket {
  id: string
  ref: string
  subject: string
  category: string
  status: string
  priority: string
  email: string
  createdAt: string
  updatedAt: string
  messages: TicketMessageRow[]
  user: { name: string | null; email: string } | null
}

const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const

const STATUS_STYLE: Record<string, string> = {
  OPEN: 'border-amber-200 bg-amber-50 text-amber-700',
  IN_PROGRESS: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  RESOLVED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  CLOSED: 'border-line bg-secondary text-ink-soft',
}

const PRIORITY_STYLE: Record<string, string> = {
  LOW: 'text-ink-soft',
  NORMAL: 'text-ink-soft',
  HIGH: 'text-orange-700 font-medium',
  URGENT: 'text-red-600 font-medium',
}

export default function SupportView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('support.manage')

  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false)

  const url = useMemo(() => {
    const params = new URLSearchParams()
    if (statusFilter !== 'all') params.set('status', statusFilter)
    return `/api/admin/support?${params.toString()}`
  }, [statusFilter])

  const { data, error, loading, refresh } = useApi<{ tickets: Ticket[] }>(url)

  const tickets = data?.tickets ?? []
  const selected = tickets.find((t) => t.id === selectedId) ?? null

  async function replyToTicket() {
    if (!selected || !reply.trim()) return
    setBusy(true)
    try {
      await apiPatch('/api/admin/support', { id: selected.id, action: 'reply', content: reply.trim() })
      toast.success('Reply sent')
      setReply('')
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Reply failed')
    } finally {
      setBusy(false)
    }
  }

  async function changeStatus(ticket: Ticket, status: string) {
    setBusy(true)
    try {
      await apiPatch('/api/admin/support', { id: ticket.id, action: 'set_status', status })
      toast.success(`${ticket.ref} marked ${status.replaceAll('_', ' ').toLowerCase()}`)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Status change failed')
    } finally {
      setBusy(false)
    }
  }

  const thread = selected ? (
    <div className="liquid-glass flex h-full flex-col rounded-xl">
      {/* Thread header */}
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <button
                className="rounded-md p-1 text-ink-soft hover:bg-muted lg:hidden"
                aria-label="Back to ticket list"
                onClick={() => setMobileThreadOpen(false)}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </button>
              <p className="font-mono text-xs text-ink-soft">{selected.ref}</p>
              <Badge variant="outline" className={cn('text-[11px]', STATUS_STYLE[selected.status] ?? 'border-line')}>
                {selected.status.replaceAll('_', ' ')}
              </Badge>
            </div>
            <h3 className="mt-1 truncate text-sm font-semibold text-ink">{selected.subject}</h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              {selected.email} - opened {fmtDate(selected.createdAt)}
            </p>
          </div>
        </div>
        {canManage ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {STATUSES.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={selected.status === s ? 'default' : 'outline'}
                className="h-7 px-2.5 text-xs"
                disabled={busy || selected.status === s}
                onClick={() => changeStatus(selected, s)}
              >
                {s === 'IN_PROGRESS' ? 'In progress' : s.charAt(0) + s.slice(1).toLowerCase()}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 thin-scroll">
        {selected.messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-soft">No messages in this thread yet.</p>
        ) : (
          selected.messages.map((m) => {
            const isSupport = m.senderType === 'SUPPORT'
            return (
              <div key={m.id} className={cn('flex', isSupport ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-xl px-3.5 py-2.5',
                    isSupport ? 'bg-mint text-ink' : 'bg-secondary text-ink'
                  )}
                >
                  <p className="text-[11px] font-medium text-ink-soft">
                    {m.senderName || m.senderType} - {fmtDate(m.createdAt)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed">{m.content}</p>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Reply */}
      {canManage ? (
        <div className="border-t border-line p-3.5">
          <Textarea
            aria-label="Reply to customer"
            placeholder="Write a reply as support..."
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            className="min-h-20"
          />
          <div className="mt-2 flex items-center justify-between">
            <p className="text-xs text-ink-soft">Replies are visible to the customer.</p>
            <Button size="sm" className="liquid-btn liquid-btn-primary h-9" disabled={busy || !reply.trim()} onClick={replyToTicket}>
              {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
              Send reply
            </Button>
          </div>
        </div>
      ) : (
        <div className="border-t border-line px-3.5 py-3 text-xs text-ink-soft">
          Read-only access. Replying requires the Support role.
        </div>
      )}
    </div>
  ) : null

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Support" description="Customer tickets routed from the help centre." />

      <RevealSide direction="left" delay={0.05} distance={48}>
      <div className="flex flex-wrap items-center gap-1.5">
        {['all', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              statusFilter === s
                ? 'border border-brand bg-mint text-brand-strong'
                : 'liquid-chip text-ink-soft hover:text-ink'
            )}
          >
            {s === 'all' ? 'All' : s === 'IN_PROGRESS' ? 'In progress' : s.charAt(0) + s.slice(1).toLowerCase()}
          </button>
        ))}
      </div>
      </RevealSide>

      {loading && !data ? (
        <TableSkeleton rows={5} cols={4} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="h-5 w-5" aria-hidden />}
          title="No tickets"
          description={statusFilter === 'all' ? 'The support inbox is clear.' : 'No tickets with this status.'}
        />
      ) : (
        <Reveal3D delay={0.12} lift={34} amount={10}>
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          {/* Ticket list */}
          <div className={cn('space-y-2', mobileThreadOpen && selected ? 'hidden lg:block' : 'block')}>
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedId(t.id)
                  setReply('')
                  setMobileThreadOpen(true)
                }}
                className={cn(
                  'glass-hover w-full rounded-xl border p-3.5 text-left transition-colors',
                  selectedId === t.id ? 'border-brand bg-mint/40' : 'border-line bg-card hover:border-brand/40'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-xs text-ink-soft">{t.ref}</p>
                  <Badge variant="outline" className={cn('text-[10px]', STATUS_STYLE[t.status] ?? 'border-line')}>
                    {t.status.replaceAll('_', ' ')}
                  </Badge>
                </div>
                <p className="mt-1.5 truncate text-[13px] font-medium text-ink">{t.subject}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className={cn('text-[11px]', PRIORITY_STYLE[t.priority] ?? 'text-ink-soft')}>
                    {t.priority.charAt(0) + t.priority.slice(1).toLowerCase()} priority
                  </p>
                  <p className="text-[11px] text-ink-soft">{t.messages.length} msg{t.messages.length === 1 ? '' : 's'}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Thread: desktop always, mobile when opened */}
          <div className={cn(selected ? (mobileThreadOpen ? 'block' : 'hidden lg:block') : 'hidden lg:block', 'min-h-[480px]')}>
            {thread}
          </div>

          {!selected ? (
            <div className="hidden items-center justify-center lg:flex">
              <p className="text-sm text-ink-soft">Select a ticket to read the thread.</p>
            </div>
          ) : null}
        </div>
        </Reveal3D>
      )}
    </div>
  )
}
