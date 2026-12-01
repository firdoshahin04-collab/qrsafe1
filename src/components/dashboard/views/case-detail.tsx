'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, apiPost, apiSend, useApi } from '@/lib/use-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Chip, CASE_STATUS_LABEL, CASE_STATUS_TONE, ChatBubble, ErrorPanel, ListSkeleton, PageHeader, fmtDateTime, safeJsonParse, showErr, timeAgo } from '../ui'
import { Reveal3D, RevealSide } from '@/components/shared/reveal'
import type { DashboardNav } from '../types'
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Copy,
  KeyRound,
  PartyPopper,
  Send,
  ShieldQuestion,
} from 'lucide-react'

interface CaseDetailPayload {
  case: {
    id: string
    ref: string
    status: string
    qr: { id: string; ref: string; name: string; category: string; status: string }
    foundReport: {
      message: string
      placeFound: string
      foundAt: string
      photo: string | null
      reporterContact: string | null
      status: string
    } | null
    messages: Array<{ id: string; senderType: string; senderName?: string | null; content: string; createdAt: string; flagged: boolean }>
    timeline: string | null
  }
  handover: { id: string; expiresAt: string; attempts: number; usedAt: string | null; active: boolean } | null
}

const ALL_STATUSES = [
  'NEW',
  'PENDING_REVIEW',
  'OWNER_NOTIFIED',
  'CONVERSATION_STARTED',
  'RETURN_ARRANGED',
  'AWAITING_HANDOVER',
  'RECOVERED',
  'CLOSED',
  'DISPUTED',
]

export default function CaseDetailView({ caseId, nav }: { caseId: string; nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<CaseDetailPayload>(`/api/cases/${caseId}`)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [statusChoice, setStatusChoice] = useState('')

  const kase = data?.case

  const timeline = useMemo(() => safeJsonParse<Array<{ at: string; event: string; note: string }>>(kase?.timeline, []), [kase])

  useEffect(() => {
    if (kase) setStatusChoice(kase.status)
  }, [kase])

  const sendReply = async () => {
    if (!reply.trim()) return
    setBusy(true)
    try {
      const res = await apiPost<{ flagged: boolean }>(`/api/cases/${caseId}`, { content: reply.trim() })
      toast.success(res.flagged ? 'Message sent (flagged for review)' : 'Message sent')
      setReply('')
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = async (status: string) => {
    setBusy(true)
    try {
      await apiPatch(`/api/cases/${caseId}`, { status })
      toast.success(`Case moved to ${CASE_STATUS_LABEL[status] ?? status}`)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" className="h-11 gap-2 pl-2" onClick={() => nav.go('lost-found')}>
          <ArrowLeft className="size-4" aria-hidden /> Back to lost & found
        </Button>
        <ListSkeleton rows={4} />
      </div>
    )
  }
  if (error || !kase) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" className="h-11 gap-2 pl-2" onClick={() => nav.go('lost-found')}>
          <ArrowLeft className="size-4" aria-hidden /> Back to lost & found
        </Button>
        <ErrorPanel message={error ?? 'Case not found'} onRetry={refresh} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Button variant="ghost" className="h-11 gap-2 pl-2" onClick={() => nav.go('lost-found')}>
        <ArrowLeft className="size-4" aria-hidden /> Back to lost & found
      </Button>

      <PageHeader
        title={`Case ${kase.ref}`}
        description={`${kase.qr.name} · ${kase.qr.category} · QR ${kase.qr.ref}`}
      >
        <Chip tone={CASE_STATUS_TONE[kase.status] ?? 'neutral'} className="text-sm">
          {CASE_STATUS_LABEL[kase.status] ?? kase.status}
        </Chip>
      </PageHeader>

      {kase.status === 'RECOVERED' ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4" role="status">
          <PartyPopper className="size-5 shrink-0 text-emerald-600" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-emerald-800">Recovered - case complete</p>
            <p className="text-sm text-emerald-700">
              &quot;{kase.qr.name}&quot; made it home. The linked item was marked recovered automatically.
            </p>
          </div>
        </div>
      ) : null}

      {/* Found report context */}
      {kase.foundReport ? (
        <Reveal3D>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Finder&apos;s report</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-4">
              {kase.foundReport.photo && kase.foundReport.photo.startsWith('data:') ? (
                <img
                  src={kase.foundReport.photo}
                  alt="Photo submitted by the finder"
                  className="h-24 w-24 rounded-lg border border-line object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <p className="text-ink">{kase.foundReport.message}</p>
                <p className="text-xs text-ink-soft">Found at: {kase.foundReport.placeFound || 'place not given'}</p>
                <p className="text-xs text-ink-soft">Found on: {fmtDateTime(kase.foundReport.foundAt)}</p>
                {kase.foundReport.reporterContact ? (
                  <p className="text-xs text-ink-soft">Contact: {kase.foundReport.reporterContact}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </Reveal3D>
      ) : null}

      {/* Status workflow */}
      <Reveal3D delay={0.05}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Case workflow</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Select value={statusChoice} onValueChange={setStatusChoice}>
              <SelectTrigger aria-label="Change case status" className="h-11 w-[240px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {CASE_STATUS_LABEL[s] ?? s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button className="liquid-btn liquid-btn-primary h-11" disabled={busy || statusChoice === kase.status} onClick={() => changeStatus(statusChoice)}>
              Apply status
            </Button>
            <Button
              variant="outline"
              className="liquid-btn liquid-btn-ghost h-11"
              disabled={busy || kase.status === 'RECOVERED'}
              onClick={() => changeStatus('RECOVERED')}
            >
              <BadgeCheck className="size-4" aria-hidden /> Mark recovered
            </Button>
          </CardContent>
        </Card>
      </Reveal3D>

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        {/* Messages */}
        <RevealSide direction="left">
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-base">Messages</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto thin-scroll pr-1">
                {kase.messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-ink-soft">
                    No messages yet. Say hello to the finder - keep it courteous and never share bank details.
                  </p>
                ) : (
                  kase.messages.map((m) => (
                    <ChatBubble
                      key={m.id}
                      side={m.senderType === 'OWNER' ? 'owner' : 'other'}
                      sender={m.senderType === 'OWNER' ? undefined : m.senderName ?? 'Finder'}
                      content={m.content}
                      createdAt={m.createdAt}
                      flagged={m.flagged}
                    />
                  ))
                )}
              </div>
              <div className="mt-4 flex gap-2 border-t border-line pt-4">
                <Input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendReply()
                    }
                  }}
                  placeholder="Reply to the finder..."
                  aria-label="Reply message"
                  className="h-11"
                  maxLength={1000}
                />
                <Button className="liquid-btn liquid-btn-primary h-11 shrink-0" onClick={sendReply} disabled={busy || !reply.trim()}>
                  <Send className="size-4" aria-hidden /> Send
                </Button>
              </div>
            </CardContent>
          </Card>
        </RevealSide>

        {/* Handover + timeline */}
        <RevealSide direction="right" delay={0.08}>
          <div className="space-y-5">
            <HandoverCard caseId={caseId} handover={data.handover} onChanged={refresh} />

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                {timeline.length === 0 ? (
                  <p className="text-sm text-ink-soft">No events recorded yet.</p>
                ) : (
                  <ol className="space-y-3 border-l border-line pl-4">
                    {[...timeline].reverse().map((t, i) => (
                      <li key={i} className="relative text-sm">
                        <span aria-hidden className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-brand bg-background" />
                        <p className="font-medium text-ink">{t.event}</p>
                        <p className="text-xs text-ink-soft">
                          {t.note} · {timeAgo(t.at)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </RevealSide>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Handover                                                            */
/* ------------------------------------------------------------------ */

function HandoverCard({
  caseId,
  handover,
  onChanged,
}: {
  caseId: string
  handover: CaseDetailPayload['handover']
  onChanged: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [codeDialogOpen, setCodeDialogOpen] = useState(false)
  const [code, setCode] = useState('')
  const [expiresInHours, setExpiresInHours] = useState(24)
  const [verifyInput, setVerifyInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [, setTick] = useState(0)

  // Re-render every 30s so the countdown stays honest.
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 30_000)
    return () => clearInterval(t)
  }, [])

  const generate = async () => {
    setBusy(true)
    try {
      const res = await apiSend<{ generated: boolean; code: string; expiresInHours: number }>(
        `/api/cases/${caseId}`,
        'PUT',
        { action: 'generate' },
      )
      setCode(res.code)
      setExpiresInHours(res.expiresInHours ?? 24)
      setCopied(false)
      setCodeDialogOpen(true)
      onChanged()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    if (!verifyInput.trim()) return
    setBusy(true)
    try {
      await apiSend(`/api/cases/${caseId}`, 'PUT', { action: 'verify', code: verifyInput.trim() })
      toast.success('Handover code verified - the finder checked out successfully')
      setVerifyInput('')
      onChanged()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const remaining = handover ? Math.max(0, new Date(handover.expiresAt).getTime() - Date.now()) : 0
  const hoursLeft = Math.floor(remaining / 3_600_000)
  const minsLeft = Math.floor((remaining % 3_600_000) / 60_000)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <KeyRound className="size-4" aria-hidden /> Handover code
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {handover?.active ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <p className="font-medium text-emerald-800">Code is active</p>
            <p className="text-xs text-emerald-700">
              Expires in {hoursLeft}h {minsLeft}m · {handover.attempts}/5 attempts used
            </p>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost mt-2 h-11 w-full" disabled={busy} onClick={generate}>
              Generate a new code
            </Button>
          </div>
        ) : handover && !handover.active ? (
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
            <p className="font-medium text-orange-800">
              {handover.usedAt ? 'Code already used' : 'Code expired or attempt limit reached'}
            </p>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost mt-2 h-11 w-full" disabled={busy} onClick={generate}>
              Generate new code
            </Button>
          </div>
        ) : (
          <>
            <p className="text-ink-soft">
              Generate a single-use code when meeting the finder. They read it back - you confirm the handover.
            </p>
            <Button className="liquid-btn liquid-btn-primary h-11 w-full" disabled={busy} onClick={generate}>
              <ShieldQuestion className="size-4" aria-hidden /> Generate handover code
            </Button>
          </>
        )}

        <div className="border-t border-line pt-3">
          <p className="text-xs font-medium text-ink">Verify a code the finder told you</p>
          <div className="mt-2 flex gap-2">
            <Input
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="6-digit code"
              aria-label="Handover code to verify"
              className="h-11 font-mono"
              maxLength={10}
            />
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11 shrink-0" disabled={busy || !verifyInput.trim()} onClick={verify}>
              Verify
            </Button>
          </div>
        </div>
      </CardContent>

      {/* One-time code dialog */}
      <Dialog open={codeDialogOpen} onOpenChange={setCodeDialogOpen}>
        <DialogContent className="rounded-2xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Handover code generated</DialogTitle>
            <DialogDescription>
              Shown only this once - store it now. Valid for {expiresInHours} hours, 5 attempts, single use.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center gap-3 py-4">
            <p className="rounded-xl border-2 border-dashed border-brand bg-accent px-6 py-3 font-mono text-2xl font-bold tracking-widest text-accent-foreground">
              {code}
            </p>
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label="Copy handover code"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code)
                  setCopied(true)
                  toast.success('Code copied')
                } catch {
                  toast.error('Copy failed - note the code manually')
                }
              }}
            >
              {copied ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </Button>
          </div>
          <DialogFooter>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setCodeDialogOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
