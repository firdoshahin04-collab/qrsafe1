'use client'

import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { apiDelete, apiPatch, apiPost, useApi } from '@/lib/use-api'
import { MetricCard } from '@/components/shared/metric-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Chip, ErrorPanel, ListSkeleton, PageHeader, fmtDate, showErr } from '../ui'
import { Reveal, Reveal3D, RevealSide } from '@/components/shared/reveal'
import { Counter } from '@/components/shared/scroll-3d'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CalendarPlus,
  Check,
  Copy,
  FileUp,
  KeyRound,
  Puzzle,
  Webhook,
} from 'lucide-react'

interface AnalyticsPayload {
  monthly: Array<{ month: string; scans: number }>
  byCategory: Record<string, number>
  byPurpose: Record<string, number>
  recovery: { total: number; recovered: number; closed: number; open: number }
  totalScans: number
}

interface ApiKeysPayload {
  keys: Array<{ id: string; name: string; prefix: string; scopes: string[]; lastUsedAt: string | null; expiresAt: string | null; revokedAt: string | null; createdAt: string }>
}

interface WebhooksPayload {
  hooks: Array<{ id: string; url: string; events: string[]; active: boolean; createdAt: string }>
}

interface AutomationPayload {
  rules: Array<{ id: string; name: string; whenEvent: string; action: string; actionArg: string | null; condition: string | null; active: boolean }>
}

interface ItemsPayload {
  items: Array<{ id: string; name: string; maintenanceDue: string | null; warrantyExpiry: string | null }>
}

const WEBHOOK_EVENTS = ['qr.created', 'qr.activated', 'qr.paused', 'qr.revoked', 'item.lost', 'case.updated']
const AUTOMATION_EVENTS = ['ITEM_LOST', 'ITEM_RECOVERED', 'QR_SCAN', 'FOUND_REPORT', 'QR_PAUSED']
const AUTOMATION_ACTIONS = ['SET_STATE', 'NOTIFY', 'MOVE_COLLECTION']
const KEY_SCOPES = ['qr:read', 'qr:write', 'items:read', 'items:write', 'cases:read', 'analytics:read']

export default function InsightsView() {
  const analytics = useApi<AnalyticsPayload>('/api/analytics')
  const keys = useApi<ApiKeysPayload>('/api/api-keys')
  const webhooks = useApi<WebhooksPayload>('/api/webhooks')
  const automation = useApi<AutomationPayload>('/api/automation')
  const items = useApi<ItemsPayload>('/api/items')

  const error = analytics.error || keys.error || webhooks.error || automation.error
  const loading = analytics.loading || keys.loading || webhooks.loading || automation.loading
  const refreshAll = () => {
    analytics.refresh()
    keys.refresh()
    webhooks.refresh()
    automation.refresh()
    items.refresh()
  }

  const categoryData = useMemo(
    () => Object.entries(analytics.data?.byCategory ?? {}).map(([name, value]) => ({ name, value })),
    [analytics.data],
  )

  // CSV import state
  const fileRef = useRef<HTMLInputElement>(null)
  const [csvRows, setCsvRows] = useState<Array<Record<string, string>>>([])
  const [csvError, setCsvError] = useState<string | null>(null)
  const [importBusy, setImportBusy] = useState(false)
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number } | null>(null)

  const handleCsv = (file: File) => {
    setCsvError(null)
    setImportResult(null)
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      const lines = text.split(/\r?\n/).filter((l) => l.trim())
      if (lines.length < 2) {
        setCsvError('File needs a header row plus at least one data row.')
        return
      }
      const headers = lines[0].split(',').map((h) => h.trim())
      const required = ['name', 'category']
      const missing = required.filter((r) => !headers.includes(r))
      if (missing.length > 0) {
        setCsvError(`Missing required column(s): ${missing.join(', ')}`)
        return
      }
      const rows = lines.slice(1, 201).map((line) => {
        const cells = line.split(',').map((c) => c.trim())
        const row: Record<string, string> = {}
        headers.forEach((h, i) => {
          row[h] = cells[i] ?? ''
        })
        return row
      })
      setCsvRows(rows)
    }
    reader.readAsText(file)
  }

  const runImport = async () => {
    setImportBusy(true)
    try {
      const payload = csvRows.map((r) => ({
        name: r.name,
        category: r.category || 'other',
        serialNumber: r.serialNumber ?? '',
        internalRef: r.internalRef ?? '',
        color: r.color ?? '',
        model: r.model ?? '',
      }))
      const res = await apiPost<{ imported: number; skipped: number }>('/api/import', { rows: payload })
      setImportResult({ imported: res.imported, skipped: res.skipped })
      toast.success(`${res.imported} items imported, ${res.skipped} skipped`)
      setCsvRows([])
      if (fileRef.current) fileRef.current.value = ''
      refreshAll()
    } catch (e) {
      showErr(e)
    } finally {
      setImportBusy(false)
    }
  }

  const exportCalendar = () => {
    const list = items.data?.items ?? []
    const events: Array<{ start: string; summary: string }> = []
    for (const it of list) {
      if (it.maintenanceDue) events.push({ start: it.maintenanceDue.slice(0, 10).replace(/-/g, ''), summary: `Maintenance due: ${it.name}` })
      if (it.warrantyExpiry) events.push({ start: it.warrantyExpiry.slice(0, 10).replace(/-/g, ''), summary: `Warranty expires: ${it.name}` })
    }
    if (events.length === 0) {
      toast.error('No maintenance or warranty dates to export yet')
      return
    }
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//QRSafe//Dashboard//EN',
      ...events.flatMap((e) => [
        'BEGIN:VEVENT',
        `UID:qrsafe-${e.start}-${e.summary.replace(/\W+/g, '-')}@qrsafe.app`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
        `DTSTART;VALUE=DATE:${e.start}`,
        `SUMMARY:${e.summary}`,
        'END:VEVENT',
      ]),
      'END:VCALENDAR',
    ].join('\r\n')
    const blob = new Blob([ics], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'qrsafe-warranty-maintenance.ics'
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Calendar with ${events.length} dates downloaded`)
  }

  const rec = analytics.data?.recovery

  return (
    <div className="space-y-6">
      <PageHeader title="Insights" description="How your identities are doing - plus developer tools when you want to go deeper.">
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={refreshAll}>
          Refresh all
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refreshAll} />
      ) : loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <>
          {/* Recovery metrics */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <MetricCard label="Total scans (6 mo)" value={<Counter value={analytics.data?.totalScans ?? 0} />} icon={<Puzzle className="size-4" aria-hidden />} tone="brand" />
            <MetricCard label="Recovery cases" value={<Counter value={rec?.total ?? 0} />} />
            <MetricCard label="Recovered" value={<Counter value={rec?.recovered ?? 0} />} tone="good" />
            <MetricCard label="Still open" value={<Counter value={rec?.open ?? 0} />} tone={rec && rec.open > 0 ? 'warn' : 'default'} />
          </div>

          {/* Charts */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Reveal3D delay={0.05}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Scans per month</CardTitle>
                </CardHeader>
                <CardContent>
                  {(analytics.data?.monthly?.length ?? 0) === 0 ? (
                    <p className="text-sm text-ink-soft">No data yet.</p>
                  ) : (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.data?.monthly ?? []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                          <ChartTooltip
                            cursor={{ fill: 'rgba(18,184,166,0.08)' }}
                            contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }}
                          />
                          <Bar dataKey="scans" name="Scans" fill="#12B8A6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Reveal3D>
            <Reveal3D delay={0.1}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Identities by category</CardTitle>
                </CardHeader>
                <CardContent>
                  {categoryData.length === 0 ? (
                    <p className="text-sm text-ink-soft">No identities yet.</p>
                  ) : (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryData} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                          <YAxis type="category" dataKey="name" width={92} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                          <ChartTooltip
                            cursor={{ fill: 'rgba(69,203,232,0.10)' }}
                            contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }}
                          />
                          <Bar dataKey="value" name="QRs" fill="#45CBE8" radius={[0, 6, 6, 0]} maxBarSize={24} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Reveal3D>
          </div>

          {/* Developer tools */}
          <Reveal>
            <section aria-labelledby="dev-tools">
              <h2
                id="dev-tools"
                className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft"
              >
                Developer tools
              </h2>
              <Accordion type="single" collapsible className="rounded-xl border border-line bg-card px-4">
                <AccordionItem value="api-keys" className="border-b border-line">
                  <AccordionTrigger className="min-h-11 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <KeyRound className="size-4 text-brand" aria-hidden /> API keys ({keys.data?.keys?.length ?? 0})
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ApiKeysSection keys={keys.data?.keys ?? []} onChanged={keys.refresh} />
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="webhooks" className="border-b border-line">
                  <AccordionTrigger className="min-h-11 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <Webhook className="size-4 text-brand" aria-hidden /> Webhooks ({webhooks.data?.hooks?.length ?? 0})
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <WebhooksSection hooks={webhooks.data?.hooks ?? []} onChanged={webhooks.refresh} />
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="automation">
                  <AccordionTrigger className="min-h-11 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <Puzzle className="size-4 text-brand" aria-hidden /> Automation rules ({automation.data?.rules?.length ?? 0})
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <AutomationSection rules={automation.data?.rules ?? []} onChanged={automation.refresh} />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>
          </Reveal>

          {/* CSV import + calendar export */}
          <div className="grid gap-4 lg:grid-cols-2">
            <RevealSide direction="left">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileUp className="size-4" aria-hidden /> Import items from CSV
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-ink-soft">
                    Columns: <span className="font-mono text-xs">name,category,serialNumber,internalRef,color,model</span>. Max 200 rows.
                  </p>
                  <Input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleCsv(f)
                    }}
                    aria-label="CSV file to import"
                    className="h-11 file:mr-3 file:h-8 file:rounded-md file:border-0 file:bg-accent file:px-3 file:text-xs file:font-medium file:text-accent-foreground"
                  />
                  {csvError ? <p role="alert" className="text-sm text-red-600">{csvError}</p> : null}
                  {csvRows.length > 0 ? (
                    <div className="rounded-lg border border-line">
                      <div className="max-h-44 overflow-y-auto thin-scroll">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 bg-muted">
                            <tr>
                              <th className="px-2 py-1.5 font-semibold">name</th>
                              <th className="px-2 py-1.5 font-semibold">category</th>
                              <th className="px-2 py-1.5 font-semibold">serial</th>
                            </tr>
                          </thead>
                          <tbody>
                            {csvRows.slice(0, 8).map((r, i) => (
                              <tr key={i} className="border-t border-line">
                                <td className="max-w-[120px] truncate px-2 py-1.5">{r.name}</td>
                                <td className="px-2 py-1.5">{r.category}</td>
                                <td className="px-2 py-1.5 font-mono">{r.serialNumber || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="border-t border-line px-2 py-1.5 text-xs text-ink-soft">
                        {csvRows.length} row{csvRows.length === 1 ? '' : 's'} parsed
                        {csvRows.length > 8 ? ' (showing first 8)' : ''}
                      </p>
                    </div>
                  ) : null}
                  {importResult ? (
                    <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                      Imported {importResult.imported}, skipped {importResult.skipped}.
                    </p>
                  ) : null}
                  <Button className="liquid-btn liquid-btn-primary h-11" disabled={csvRows.length === 0 || importBusy} onClick={runImport}>
                    {importBusy ? 'Importing...' : `Import ${csvRows.length || ''} item${csvRows.length === 1 ? '' : 's'}`}
                  </Button>
                </CardContent>
              </Card>
            </RevealSide>

            <RevealSide direction="right" delay={0.08}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarPlus className="size-4" aria-hidden /> Calendar export
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-ink-soft">
                    Exports every maintenance-due and warranty-expiry date as calendar events (.ics). Works with
                    Google Calendar, Outlook and Apple Calendar.
                  </p>
                  <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={exportCalendar} disabled={loading}>
                    Download .ics
                  </Button>
                </CardContent>
              </Card>
            </RevealSide>
          </div>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* API keys                                                            */
/* ------------------------------------------------------------------ */

function ApiKeysSection({ keys, onChanged }: { keys: ApiKeysPayload['keys']; onChanged: () => void }) {
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['qr:read'])
  const [expiry, setExpiry] = useState('90')
  const [busy, setBusy] = useState(false)
  const [secret, setSecret] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiKeysPayload['keys'][number] | null>(null)

  const create = async () => {
    if (name.trim().length < 2) {
      toast.error('Key name needs at least 2 characters')
      return
    }
    if (scopes.length === 0) {
      toast.error('Pick at least one scope')
      return
    }
    setBusy(true)
    try {
      const res = await apiPost<{ secret: string }>('/api/api-keys', {
        name: name.trim(),
        scopes,
        expiresInDays: Number(expiry),
      })
      setCreateOpen(false)
      setSecret(res.secret)
      setCopied(false)
      setName('')
      setScopes(['qr:read'])
      onChanged()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="flex justify-end">
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setCreateOpen(true)}>
          <KeyRound className="size-4" aria-hidden /> Create key
        </Button>
      </div>
      {keys.length === 0 ? (
        <p className="text-sm text-ink-soft">No API keys. Create one to integrate QRSafe with your own systems.</p>
      ) : (
        <ul className="divide-y divide-line">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">
                  {k.name} <span className="font-mono text-xs text-ink-soft">{k.prefix}...</span>
                </p>
                <p className="text-xs text-ink-soft">
                  Expires {fmtDate(k.expiresAt)} · last used {k.lastUsedAt ? fmtDate(k.lastUsedAt) : 'never'}
                </p>
              </div>
              {k.scopes.map((s) => (
                <Chip key={s} tone="neutral">
                  {s}
                </Chip>
              ))}
              {k.revokedAt ? (
                <Chip tone="danger">Revoked</Chip>
              ) : (
                <Button variant="outline" className="h-11 text-xs" onClick={() => setDeleteTarget(k)}>
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Create API key</DialogTitle>
            <DialogDescription>Scope it tightly - you can always create more.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="key-name" className="text-sm font-medium text-ink">Name</label>
              <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={60} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Scopes</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {KEY_SCOPES.map((s) => (
                  <label key={s} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
                    <Checkbox
                      checked={scopes.includes(s)}
                      onCheckedChange={(v) => setScopes((prev) => (v === true ? [...prev, s] : prev.filter((x) => x !== s)))}
                    />
                    <span className="font-mono text-xs">{s}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-ink">Expires in</label>
              <Select value={expiry} onValueChange={setExpiry}>
                <SelectTrigger aria-label="Key expiry" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                  <SelectItem value="365">1 year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setCreateOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={create} disabled={busy}>
              {busy ? 'Creating...' : 'Create key'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Secret shown once */}
      <Dialog open={!!secret} onOpenChange={(v) => !v && setSecret(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Your API key secret</DialogTitle>
            <DialogDescription>
              Shown only this once. It is stored hashed - copy it now or it is gone forever.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input readOnly value={secret ?? ''} className="h-11 font-mono text-xs" aria-label="API key secret" />
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label="Copy secret"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(secret ?? '')
                  setCopied(true)
                  toast.success('Secret copied')
                } catch {
                  toast.error('Copy failed')
                }
              }}
            >
              {copied ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </Button>
          </div>
          <DialogFooter>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setSecret(null)}>
              I saved it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Anything using this key stops working immediately. There is no pause for API keys - create a new one if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={async (e) => {
                e.preventDefault()
                if (!deleteTarget) return
                try {
                  await apiDelete(`/api/api-keys?id=${deleteTarget.id}`)
                  toast.success('Key revoked')
                  setDeleteTarget(null)
                  onChanged()
                } catch (err) {
                  showErr(err)
                }
              }}
            >
              Revoke key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Webhooks                                                            */
/* ------------------------------------------------------------------ */

function WebhooksSection({ hooks, onChanged }: { hooks: WebhooksPayload['hooks']; onChanged: () => void }) {
  const [createOpen, setCreateOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [events, setEvents] = useState<string[]>(['qr.activated'])
  const [busy, setBusy] = useState(false)
  const [signingSecret, setSigningSecret] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<WebhooksPayload['hooks'][number] | null>(null)

  const create = async () => {
    if (!url.trim().startsWith('https://')) {
      toast.error('Only https endpoints are allowed')
      return
    }
    if (events.length === 0) {
      toast.error('Subscribe to at least one event')
      return
    }
    setBusy(true)
    try {
      const res = await apiPost<{ signingSecret: string }>('/api/webhooks', { url: url.trim(), events })
      setCreateOpen(false)
      setSigningSecret(res.signingSecret)
      setCopied(false)
      setUrl('')
      onChanged()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="flex justify-end">
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setCreateOpen(true)}>
          <Webhook className="size-4" aria-hidden /> Add endpoint
        </Button>
      </div>
      {hooks.length === 0 ? (
        <p className="text-sm text-ink-soft">No webhook endpoints. Get notified at your own URL when things happen.</p>
      ) : (
        <ul className="divide-y divide-line">
          {hooks.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-xs text-ink">{h.url}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {h.events.map((e) => (
                    <Chip key={e} tone="neutral">
                      {e}
                    </Chip>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-ink-soft">{h.active ? 'Active' : 'Paused'}</span>
                <Switch
                  checked={h.active}
                  onCheckedChange={async (v) => {
                    try {
                      await apiPatch('/api/webhooks', { id: h.id, active: v })
                      onChanged()
                    } catch (e) {
                      showErr(e)
                    }
                  }}
                  aria-label={`Toggle webhook ${h.url}`}
                />
                <Button variant="ghost" className="h-11 text-xs text-red-600" onClick={() => setDeleteTarget(h)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Add webhook endpoint</DialogTitle>
            <DialogDescription>Only https URLs. You will get a signing secret to verify payloads.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="hook-url" className="text-sm font-medium text-ink">Endpoint URL</label>
              <Input
                id="hook-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-11 font-mono text-xs"
                placeholder="https://example.com/hooks/qrsafe"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Events</p>
              <div className="grid grid-cols-2 gap-x-4">
                {WEBHOOK_EVENTS.map((e) => (
                  <label key={e} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
                    <Checkbox
                      checked={events.includes(e)}
                      onCheckedChange={(v) => setEvents((prev) => (v === true ? [...prev, e] : prev.filter((x) => x !== e)))}
                    />
                    <span className="font-mono text-xs">{e}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setCreateOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={create} disabled={busy}>
              {busy ? 'Adding...' : 'Add endpoint'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Signing secret */}
      <Dialog open={!!signingSecret} onOpenChange={(v) => !v && setSigningSecret(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Signing secret</DialogTitle>
            <DialogDescription>Store it now - it is shown only once.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input readOnly value={signingSecret ?? ''} className="h-11 font-mono text-xs" aria-label="Webhook signing secret" />
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label="Copy signing secret"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(signingSecret ?? '')
                  setCopied(true)
                  toast.success('Secret copied')
                } catch {
                  toast.error('Copy failed')
                }
              }}
            >
              {copied ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </Button>
          </div>
          <DialogFooter>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setSigningSecret(null)}>
              I saved it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this webhook?</AlertDialogTitle>
            <AlertDialogDescription>
              Deliveries to this endpoint stop immediately. The signing secret becomes useless.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={async (e) => {
                e.preventDefault()
                if (!deleteTarget) return
                try {
                  await apiDelete(`/api/webhooks?id=${deleteTarget.id}`)
                  toast.success('Webhook deleted')
                  setDeleteTarget(null)
                  onChanged()
                } catch (err) {
                  showErr(err)
                }
              }}
            >
              Delete webhook
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Automation                                                          */
/* ------------------------------------------------------------------ */

function AutomationSection({ rules, onChanged }: { rules: AutomationPayload['rules']; onChanged: () => void }) {
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [whenEvent, setWhenEvent] = useState('ITEM_LOST')
  const [action, setAction] = useState('NOTIFY')
  const [actionArg, setActionArg] = useState('')
  const [condition, setCondition] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AutomationPayload['rules'][number] | null>(null)

  const create = async () => {
    if (name.trim().length < 2) {
      toast.error('Rule name needs at least 2 characters')
      return
    }
    setBusy(true)
    try {
      await apiPost('/api/automation', {
        name: name.trim(),
        whenEvent,
        action,
        actionArg: actionArg.trim(),
        condition: condition.trim(),
      })
      toast.success('Automation rule created')
      setCreateOpen(false)
      setName('')
      setWhenEvent('ITEM_LOST')
      setAction('NOTIFY')
      setActionArg('')
      setCondition('')
      onChanged()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="flex justify-end">
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setCreateOpen(true)}>
          <Puzzle className="size-4" aria-hidden /> New rule
        </Button>
      </div>
      {rules.length === 0 ? (
        <p className="text-sm text-ink-soft">
          No rules yet. Build simple WHEN/THEN automations - e.g. WHEN an item is lost THEN notify the family.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {rules.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{r.name}</p>
                <p className="text-xs text-ink-soft">
                  WHEN {r.whenEvent.replaceAll('_', ' ')} THEN {r.action.replaceAll('_', ' ')}
                  {r.actionArg ? ` (${r.actionArg})` : ''}
                  {r.condition ? ` · if ${r.condition}` : ''}
                </p>
              </div>
              <span className="text-xs text-ink-soft">{r.active ? 'On' : 'Off'}</span>
              <Switch
                checked={r.active}
                onCheckedChange={async (v) => {
                  try {
                    await apiPatch('/api/automation', { id: r.id, active: v })
                    onChanged()
                  } catch (e) {
                    showErr(e)
                  }
                }}
                aria-label={`Toggle rule ${r.name}`}
              />
              <Button variant="ghost" className="h-11 text-xs text-red-600" onClick={() => setDeleteTarget(r)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">New automation rule</DialogTitle>
            <DialogDescription>Simple WHEN/THEN rules. Conditions are plain text notes for now.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="rule-name" className="text-sm font-medium text-ink">Rule name</label>
              <Input id="rule-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={60} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink">WHEN</label>
                <Select value={whenEvent} onValueChange={setWhenEvent}>
                  <SelectTrigger aria-label="Trigger event" className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUTOMATION_EVENTS.map((e) => (
                      <SelectItem key={e} value={e}>
                        {e.replaceAll('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink">THEN</label>
                <Select value={action} onValueChange={setAction}>
                  <SelectTrigger aria-label="Action" className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUTOMATION_ACTIONS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a.replaceAll('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rule-arg" className="text-sm font-medium text-ink">Action argument</label>
              <Input
                id="rule-arg"
                value={actionArg}
                onChange={(e) => setActionArg(e.target.value)}
                className="h-11"
                maxLength={300}
                placeholder="e.g. collection id, message text..."
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rule-cond" className="text-sm font-medium text-ink">Condition (optional)</label>
              <Input
                id="rule-cond"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="h-11"
                maxLength={300}
                placeholder="e.g. category = Electronics"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setCreateOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={create} disabled={busy}>
              {busy ? 'Creating...' : 'Create rule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>This automation stops running immediately and is not recoverable.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={async (e) => {
                e.preventDefault()
                if (!deleteTarget) return
                try {
                  await apiDelete(`/api/automation?id=${deleteTarget.id}`)
                  toast.success('Rule deleted')
                  setDeleteTarget(null)
                  onChanged()
                } catch (err) {
                  showErr(err)
                }
              }}
            >
              Delete rule
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
