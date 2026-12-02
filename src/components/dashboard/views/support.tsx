'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Chip,
  ChatBubble,
  TICKET_STATUS_TONE,
  ErrorPanel,
  ListSkeleton,
  PageHeader,
  fmtDateTime,
  showErr,
  timeAgo,
} from '../ui'
import { RevealSide } from '@/components/shared/reveal'
import { LifeBuoy, Plus, Send } from 'lucide-react'

interface Ticket {
  id: string
  ref: string
  subject: string
  status: string
  category: string | null
  createdAt: string
  updatedAt: string
  messages: Array<{ id: string; senderType: string; senderName: string | null; content: string; createdAt: string }>
}

interface TicketsPayload {
  tickets: Ticket[]
}

const CATEGORIES = ['GENERAL', 'BILLING', 'TECHNICAL', 'PRIVACY', 'OTHER']

export default function SupportView() {
  const { data, error, loading, refresh } = useApi<TicketsPayload>('/api/support')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('GENERAL')
  const [message, setMessage] = useState('')

  const tickets = data?.tickets ?? []
  const selected = tickets.find((t) => t.id === selectedId) ?? null

  useEffect(() => {
    if (!selectedId && tickets.length > 0) setSelectedId(tickets[0].id)
  }, [tickets, selectedId])

  const sendReply = async () => {
    // `busy` guard: Enter in the input ALSO fired sendReply while the button
    // was disabled, so Enter-Enter double-posted the same reply.
    if (busy || !selected || !reply.trim()) return
    setBusy(true)
    try {
      await apiPost(`/api/support/${selected.id}`, { content: reply.trim() })
      toast.success('Reply sent')
      setReply('')
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const createTicket = async () => {
    if (subject.trim().length < 4) {
      toast.error('Subject needs at least 4 characters')
      return
    }
    if (message.trim().length < 5) {
      toast.error('Describe the issue in at least 5 characters')
      return
    }
    setBusy(true)
    try {
      const res = await apiPost<{ ticket: { ref: string } }>('/api/support', {
        subject: subject.trim(),
        message: message.trim(),
        category,
      })
      toast.success(`Ticket ${res.ticket.ref} created`)
      setNewOpen(false)
      setSubject('')
      setMessage('')
      setCategory('GENERAL')
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Support" description="Real humans, reasonable hours. Tickets usually answered within a day.">
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setNewOpen(true)}>
          <Plus className="size-4" aria-hidden /> New ticket
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading && !data ? (
        <ListSkeleton rows={4} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="size-5" aria-hidden />}
          title="No support tickets"
          description="Anything not working as expected? Open a ticket and we will jump on it."
          action={
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setNewOpen(true)}>
              <Plus className="size-4" aria-hidden /> Open a ticket
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
          {/* Ticket list */}
          <RevealSide direction="left">
            <Card className="h-fit">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Tickets</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 p-2">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                      selectedId === t.id ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{t.subject}</span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <Chip tone={TICKET_STATUS_TONE[t.status] ?? 'neutral'}>{t.status}</Chip>
                      <span className="text-[11px] text-ink-soft">{timeAgo(t.updatedAt)}</span>
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          </RevealSide>

          {/* Thread */}
          {selected ? (
            <RevealSide direction="right" delay={0.08}>
              <Card className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">{selected.subject}</CardTitle>
                    <Chip tone={TICKET_STATUS_TONE[selected.status] ?? 'neutral'}>{selected.status}</Chip>
                    {selected.category ? <Chip tone="neutral">{selected.category}</Chip> : null}
                    <span className="ml-auto font-mono text-xs text-ink-soft">{selected.ref}</span>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col">
                  <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto thin-scroll pr-1">
                    {selected.messages.map((m) => (
                      <ChatBubble
                        key={m.id}
                        side={m.senderType === 'CUSTOMER' ? 'owner' : 'other'}
                        sender={m.senderType === 'CUSTOMER' ? undefined : m.senderName ?? 'Support'}
                        content={m.content}
                        createdAt={m.createdAt}
                      />
                    ))}
                  </div>
                  {selected.status === 'CLOSED' || selected.status === 'RESOLVED' ? (
                    <p className="mt-4 rounded-lg bg-muted px-3 py-2 text-center text-sm text-ink-soft">
                      This ticket is {selected.status.toLowerCase()}. Open a new ticket if the issue returns.
                    </p>
                  ) : (
                    <div className="mt-4 flex gap-2 border-t border-line pt-4">
                      <Input
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            sendReply()
                          }
                        }}
                        placeholder="Write a reply..."
                        aria-label="Ticket reply"
                        className="h-11"
                        maxLength={2000}
                      />
                      <Button className="liquid-btn liquid-btn-primary h-11 shrink-0" onClick={sendReply} disabled={busy || !reply.trim()}>
                        <Send className="size-4" aria-hidden /> Send
                      </Button>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-ink-soft">Opened {fmtDateTime(selected.createdAt)}</p>
                </CardContent>
              </Card>
            </RevealSide>
          ) : null}
        </div>
      )}

      {/* New ticket dialog */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">New support ticket</DialogTitle>
            <DialogDescription>The more detail you give, the faster we can help.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ticket-subject" className="text-sm font-medium text-ink">Subject</label>
              <Input
                id="ticket-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-11"
                maxLength={140}
                placeholder="e.g. QR cards not delivered"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-ink">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Ticket category" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ticket-message" className="text-sm font-medium text-ink">Message</label>
              <Textarea
                id="ticket-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Describe the issue..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setNewOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={createTicket} disabled={busy}>
              {busy ? 'Creating...' : 'Create ticket'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
