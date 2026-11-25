'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, apiPost, useApi } from '@/lib/use-api'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import {
  Chip,
  CONTACT_ACTION_LABEL,
  ErrorPanel,
  Field,
  ListSkeleton,
  PURPOSE_META,
  SectionTitle,
  VIS_FIELD_LABEL,
  fmtDateTime,
  safeJsonParse,
  showErr,
  timeAgo,
} from '../ui'
import { OpenPreviewButton } from './preview-dialog'
import type { DashboardNav } from '../types'
import {
  ArrowLeft,
  Ban,
  Check,
  Download,
  History,
  PauseCircle,
  PlayCircle,
  Plus,
  ScanLine,
  Trash2,
} from 'lucide-react'

interface QrFull {
  id: string
  ref: string
  purpose: string
  name: string
  category: string
  status: string
  theme: string
  accent: string
  language: string
  publicName: string | null
  publicInstructions: string | null
  description: string | null
  privateNotes: string | null
  privateMeta: string | null
  fieldVisibility: string | null
  contactActions: string | null
  medicalAlert: string | null
  medicalAlertOn: boolean
  lastScanAt: string | null
  createdAt: string
  collectionId: string | null
}

interface DetailPayload {
  qr: QrFull
  history: Array<{ id: string; fromStatus: string | null; toStatus: string; reason: string | null; actor: string; createdAt: string }>
  versions: Array<{ id: string; version: number; snapshot: string; note: string | null; createdAt: string }>
  scans: Array<{ id: string; result: string; createdAt: string }>
  item: { id: string; name: string; state: string } | null
  emergency: { id: string; personName: string } | null
}

const PRESETS: Record<string, string[]> = {
  max_privacy: ['category'],
  standard: ['publicName', 'category', 'instructions', 'language'],
  emergency: ['publicName', 'category', 'instructions', 'language', 'medicalAlert'],
  family: ['publicName', 'instructions', 'language'],
}

const VIS_KEYS = ['publicName', 'photo', 'description', 'instructions', 'language', 'medicalAlert'] as const

export default function QrDetailView({ qrId, nav }: { qrId: string; nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<DetailPayload>(`/api/qrs/${qrId}`)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  if (loading) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" className="h-11 gap-2 pl-2" onClick={() => nav.go('qrs')}>
          <ArrowLeft className="size-4" aria-hidden /> All identities
        </Button>
        <ListSkeleton rows={4} />
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" className="h-11 gap-2 pl-2" onClick={() => nav.go('qrs')}>
          <ArrowLeft className="size-4" aria-hidden /> All identities
        </Button>
        <ErrorPanel message={error ?? 'Identity not found'} onRetry={refresh} />
      </div>
    )
  }

  const qr = data.qr
  const meta = PURPOSE_META[qr.purpose]

  const doStatus = async (action: 'activate' | 'pause' | 'revoke') => {
    setBusy(true)
    try {
      await apiPost(`/api/qrs/${qr.id}/status`, { action })
      toast.success(action === 'activate' ? 'Identity active' : action === 'pause' ? 'Identity paused' : 'Identity revoked')
      setRevokeOpen(false)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Button variant="ghost" className="h-11 gap-2 pl-2" onClick={() => nav.go('qrs')}>
        <ArrowLeft className="size-4" aria-hidden /> All identities
      </Button>

      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">{qr.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <span className="font-mono">{qr.ref}</span>
            <StatusBadge status={qr.status} />
            <Chip>{qr.category}</Chip>
            {meta ? <Chip tone="brand">{meta.label}</Chip> : null}
            {data.item ? <Chip tone="info">Linked item: {data.item.name}</Chip> : null}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <OpenPreviewButton qrId={qr.id} qrName={qr.name} />
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted p-1">
          <TabsTrigger value="overview" className="min-h-11">Overview</TabsTrigger>
          <TabsTrigger value="identity" className="min-h-11">Identity</TabsTrigger>
          <TabsTrigger value="public" className="min-h-11">Public profile</TabsTrigger>
          <TabsTrigger value="privacy" className="min-h-11">Privacy</TabsTrigger>
          <TabsTrigger value="security" className="min-h-11">Security</TabsTrigger>
          <TabsTrigger value="scans" className="min-h-11">Scans</TabsTrigger>
          <TabsTrigger value="history" className="min-h-11">History</TabsTrigger>
          <TabsTrigger value="download" className="min-h-11">Download</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">At a glance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="flex justify-between"><span className="text-ink-soft">Status</span> <StatusBadge status={qr.status} /></p>
                <p className="flex justify-between"><span className="text-ink-soft">Created</span> <span>{fmtDateTime(qr.createdAt)}</span></p>
                <p className="flex justify-between"><span className="text-ink-soft">Last scanned</span> <span>{timeAgo(qr.lastScanAt)}</span></p>
                <p className="flex justify-between"><span className="text-ink-soft">Language</span> <span>{qr.language === 'hi' ? 'Hindi' : 'English'}</span></p>
                {qr.description ? (
                  <p className="border-t border-line pt-2 text-ink-soft">{qr.description}</p>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent scans</CardTitle>
              </CardHeader>
              <CardContent>
                {data.scans.length === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-ink-soft">
                    <ScanLine className="size-4" aria-hidden /> No scans recorded yet.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {data.scans.slice(0, 5).map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
                        <Chip tone={s.result === 'APPROVED' ? 'good' : s.result === 'REVOKED' ? 'danger' : 'warn'}>
                          {s.result}
                        </Chip>
                        <span className="text-xs text-ink-soft">{fmtDateTime(s.createdAt)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* IDENTITY */}
        <TabsContent value="identity" className="mt-4">
          <IdentityTab qr={qr} onSaved={refresh} />
        </TabsContent>

        {/* PUBLIC PROFILE */}
        <TabsContent value="public" className="mt-4">
          <PublicProfileTab qr={qr} onSaved={refresh} />
        </TabsContent>

        {/* PRIVACY */}
        <TabsContent value="privacy" className="mt-4">
          <PrivacyTab qr={qr} onSaved={refresh} />
        </TabsContent>

        {/* SECURITY */}
        <TabsContent value="security" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lifecycle controls</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button
                className="h-11"
                disabled={busy || qr.status === 'ACTIVE' || qr.status === 'REVOKED'}
                onClick={() => doStatus('activate')}
              >
                <PlayCircle className="size-4" aria-hidden /> Activate
              </Button>
              <Button
                variant="outline"
                className="h-11"
                disabled={busy || qr.status !== 'ACTIVE'}
                onClick={() => doStatus('pause')}
              >
                <PauseCircle className="size-4" aria-hidden /> Pause
              </Button>
              <Button
                variant="destructive"
                className="h-11"
                disabled={busy || qr.status === 'REVOKED'}
                onClick={() => setRevokeOpen(true)}
              >
                <Ban className="size-4" aria-hidden /> Revoke permanently
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status history</CardTitle>
            </CardHeader>
            <CardContent>
              {data.history.length === 0 ? (
                <p className="text-sm text-ink-soft">No status changes recorded.</p>
              ) : (
                <ol className="space-y-3 border-l border-line pl-4">
                  {data.history.map((h) => (
                    <li key={h.id} className="relative text-sm">
                      <span aria-hidden className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-brand bg-background" />
                      <p className="font-medium text-ink">
                        {h.fromStatus ? `${h.fromStatus} -> ${h.toStatus}` : h.toStatus}
                      </p>
                      <p className="text-xs text-ink-soft">
                        {h.reason ?? 'No reason given'} · by {h.actor} · {fmtDateTime(h.createdAt)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* SCANS */}
        <TabsContent value="scans" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Scan log</CardTitle>
            </CardHeader>
            <CardContent>
              {data.scans.length === 0 ? (
                <p className="text-sm text-ink-soft">Nobody has scanned this identity yet.</p>
              ) : (
                <ol className="space-y-3 border-l border-line pl-4">
                  {data.scans.map((s) => (
                    <li key={s.id} className="relative flex flex-wrap items-center gap-2 text-sm">
                      <span aria-hidden className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-brand bg-background" />
                      <Chip tone={s.result === 'APPROVED' ? 'good' : s.result === 'REVOKED' ? 'danger' : 'warn'}>
                        {s.result}
                      </Chip>
                      <span className="text-xs text-ink-soft">{fmtDateTime(s.createdAt)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* HISTORY / VERSIONS */}
        <TabsContent value="history" className="mt-4">
          <VersionsTab qrId={qr.id} versions={data.versions} onRestored={refresh} />
        </TabsContent>

        {/* DOWNLOAD */}
        <TabsContent value="download" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Download your code</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-ink-soft">
                Print it, stick it on the item, or embed it anywhere. The code never changes - only what it reveals does.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button className="h-11" onClick={() => (window.location.href = `/api/qrs/${qr.id}/download?format=png`)}>
                  <Download className="size-4" aria-hidden /> PNG (print quality)
                </Button>
                <Button variant="outline" className="h-11" onClick={() => (window.location.href = `/api/qrs/${qr.id}/download?format=svg`)}>
                  <Download className="size-4" aria-hidden /> SVG (vector)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Revoke confirmation */}
      <AlertDialog open={revokeOpen} onOpenChange={setRevokeOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke "{qr.name}"?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  Revoking <strong>permanently disables this QR</strong>. Old codes never work again and the
                  public page will only show a revoked notice.
                </p>
                <p>This cannot be undone.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={(e) => {
                e.preventDefault()
                doStatus('revoke')
              }}
            >
              Revoke permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Identity tab                                                        */
/* ------------------------------------------------------------------ */

function IdentityTab({ qr, onSaved }: { qr: QrFull; onSaved: () => void }) {
  const [name, setName] = useState(qr.name)
  const [category, setCategory] = useState(qr.category)
  const [description, setDescription] = useState(qr.description ?? '')
  const [privateNotes, setPrivateNotes] = useState(qr.privateNotes ?? '')
  const [metaRows, setMetaRows] = useState<Array<{ key: string; value: string }>>(() => {
    const m = safeJsonParse<Record<string, string>>(qr.privateMeta, {})
    return Object.entries(m).map(([key, value]) => ({ key, value: String(value) }))
  })
  const [busy, setBusy] = useState(false)

  const save = async () => {
    const meta: Record<string, string> = {}
    for (const row of metaRows) {
      if (row.key.trim()) meta[row.key.trim()] = row.value
    }
    setBusy(true)
    try {
      await apiPatch(`/api/qrs/${qr.id}`, {
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        privateNotes: privateNotes.trim(),
        privateMeta: JSON.stringify(meta),
        note: 'Identity details edited',
      })
      toast.success('Identity updated')
      onSaved()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Private identity details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={80} />
          </Field>
          <Field label="Category">
            <Input value={category} onChange={(e) => setCategory(e.target.value)} className="h-11" maxLength={40} />
          </Field>
        </div>
        <Field label="Description" hint="Private context for you and support staff.">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={500} />
        </Field>
        <Field label="Private notes">
          <Textarea value={privateNotes} onChange={(e) => setPrivateNotes(e.target.value)} rows={3} maxLength={1000} />
        </Field>

        <div>
          <SectionTitle>Custom metadata (private)</SectionTitle>
          <div className="space-y-2">
            {metaRows.map((row, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={row.key}
                  onChange={(e) => setMetaRows((rows) => rows.map((r, j) => (j === i ? { ...r, key: e.target.value } : r)))}
                  placeholder="Key (e.g. IMEI)"
                  className="h-11 w-1/3"
                  maxLength={40}
                  aria-label={`Metadata key ${i + 1}`}
                />
                <Input
                  value={row.value}
                  onChange={(e) => setMetaRows((rows) => rows.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))}
                  placeholder="Value"
                  className="h-11 flex-1"
                  maxLength={200}
                  aria-label={`Metadata value ${i + 1}`}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 shrink-0 text-red-600"
                  aria-label={`Remove metadata row ${i + 1}`}
                  onClick={() => setMetaRows((rows) => rows.filter((_, j) => j !== i))}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              className="h-11"
              onClick={() => setMetaRows((rows) => [...rows, { key: '', value: '' }])}
            >
              <Plus className="size-4" aria-hidden /> Add key-value pair
            </Button>
          </div>
        </div>

        <div className="flex justify-end">
          <Button className="h-11" onClick={save} disabled={busy}>
            {busy ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Public profile tab                                                  */
/* ------------------------------------------------------------------ */

function PublicProfileTab({ qr, onSaved }: { qr: QrFull; onSaved: () => void }) {
  const [publicName, setPublicName] = useState(qr.publicName ?? '')
  const [publicInstructions, setPublicInstructions] = useState(qr.publicInstructions ?? '')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      await apiPatch(`/api/qrs/${qr.id}`, {
        publicName: publicName.trim(),
        publicInstructions: publicInstructions.trim(),
        note: 'Public profile edited',
      })
      toast.success('Public profile saved')
      onSaved()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">What the scanner sees first</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field label="Public display name" hint="Leave empty to show nothing - the category chip still appears.">
          <Input value={publicName} onChange={(e) => setPublicName(e.target.value)} className="h-11" maxLength={60} />
        </Field>
        <Field label="Public instructions">
          <Textarea
            value={publicInstructions}
            onChange={(e) => setPublicInstructions(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="e.g. Please tap 'I found this' - the owner gets notified instantly."
          />
        </Field>
        <div className="flex justify-end">
          <Button className="h-11" onClick={save} disabled={busy}>
            {busy ? 'Saving...' : 'Save public profile'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Privacy tab                                                         */
/* ------------------------------------------------------------------ */

function PrivacyTab({ qr, onSaved }: { qr: QrFull; onSaved: () => void }) {
  const initialVis = useMemo(() => {
    const vis = safeJsonParse<Record<string, boolean>>(qr.fieldVisibility, {})
    // Defaults mirror the server: category and language stay visible unless opted out.
    return {
      publicName: false,
      photo: false,
      description: false,
      instructions: false,
      language: true,
      medicalAlert: false,
      ...vis,
    }
  }, [qr.fieldVisibility])

  const [vis, setVis] = useState<Record<string, boolean>>(initialVis)
  const [actions, setActions] = useState<Record<string, boolean>>(() => ({
    secureMessage: true,
    foundReport: true,
    revealPhone: false,
    ...safeJsonParse<Record<string, boolean>>(qr.contactActions, {}),
  }))
  const [medicalAlert, setMedicalAlert] = useState(qr.medicalAlert ?? '')
  const [medicalAlertOn, setMedicalAlertOn] = useState(qr.medicalAlertOn)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setVis(initialVis)
  }, [initialVis])

  const applyPreset = (preset: string) => {
    const fields = PRESETS[preset] ?? []
    const next: Record<string, boolean> = {
      publicName: false,
      photo: false,
      description: false,
      instructions: false,
      language: false,
      medicalAlert: false,
    }
    for (const f of fields) next[f] = true
    setVis(next)
    if (!next.medicalAlert) {
      setMedicalAlertOn(false)
      setConsent(false)
    }
  }

  const save = async () => {
    if (medicalAlertOn && !consent) {
      toast.error('Please tick the explicit consent box to publish a medical alert')
      return
    }
    setBusy(true)
    try {
      await apiPatch(`/api/qrs/${qr.id}`, {
        fieldVisibility: JSON.stringify(vis),
        contactActions: JSON.stringify(actions),
        medicalAlert: medicalAlert.trim(),
        medicalAlertOn,
        note: 'Privacy settings updated',
      })
      toast.success('Privacy settings saved')
      onSaved()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Privacy presets</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {Object.entries(PRESETS).map(([key, fields]) => (
            <Button key={key} variant="outline" className="h-11" onClick={() => applyPreset(key)}>
              {key === 'max_privacy'
                ? 'Maximum Privacy'
                : key === 'standard'
                  ? 'Standard'
                  : key === 'emergency'
                    ? 'Emergency Essentials'
                    : 'Family Controlled'}
              <span className="sr-only">, {fields.length} public fields</span>
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Public fields</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {VIS_KEYS.map((key) => (
            <div key={key} className="flex items-center justify-between gap-3 rounded-lg px-1 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{VIS_FIELD_LABEL[key]}</p>
                {key === 'photo' ? (
                  <p className="text-xs text-ink-soft">Risk: shows what the item looks like</p>
                ) : key === 'description' ? (
                  <p className="text-xs text-ink-soft">Risk: visible to anyone who scans</p>
                ) : key === 'medicalAlert' ? (
                  <p className="text-xs text-red-600">Sensitive health information - extra consent required</p>
                ) : null}
              </div>
              <Switch
                checked={!!vis[key]}
                onCheckedChange={(v) => {
                  setVis((s) => ({ ...s, [key]: v }))
                  if (key === 'medicalAlert' && !v) {
                    setMedicalAlertOn(false)
                    setConsent(false)
                  }
                }}
                aria-label={`Toggle public field ${VIS_FIELD_LABEL[key]}`}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contact actions for finders</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {Object.entries(CONTACT_ACTION_LABEL).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-3 rounded-lg px-1 py-2.5">
              <div>
                <p className="text-sm font-medium text-ink">{label}</p>
                {key === 'revealPhone' ? (
                  <p className="text-xs text-ink-soft">Risk: exposes your personal number - prefer secure messaging</p>
                ) : null}
              </div>
              <Switch
                checked={!!actions[key]}
                onCheckedChange={(v) => setActions((s) => ({ ...s, [key]: v }))}
                aria-label={`Toggle ${label}`}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Medical alert</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Medical alert text" hint="e.g. Type 1 diabetic - insulin in front pocket.">
            <Input
              value={medicalAlert}
              onChange={(e) => setMedicalAlert(e.target.value)}
              className="h-11"
              maxLength={200}
            />
          </Field>
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-semibold text-red-700">
              This will be shown publicly during emergency scans.
            </p>
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
              <Switch
                checked={medicalAlertOn}
                onCheckedChange={(v) => {
                  if (v && !consent) {
                    toast.error('Tick the consent checkbox first')
                    return
                  }
                  setMedicalAlertOn(v)
                  if (!v) setConsent(false)
                }}
                aria-label="Publish medical alert"
              />
              Publish medical alert publicly
            </label>
            <label className="mt-2 flex min-h-11 cursor-pointer items-start gap-2 text-sm text-ink">
              <Checkbox
                checked={consent}
                onCheckedChange={(v) => {
                  setConsent(v === true)
                  if (v !== true) setMedicalAlertOn(false)
                }}
                className="mt-1"
                aria-label="Explicit consent to publish medical alert"
              />
              <span>
                I explicitly consent to publishing this medical information to anyone who scans this code.
              </span>
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button className="h-11" onClick={save} disabled={busy}>
          <Check className="size-4" aria-hidden /> {busy ? 'Saving...' : 'Save privacy settings'}
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Versions / restore                                                  */
/* ------------------------------------------------------------------ */

function VersionsTab({
  qrId,
  versions,
  onRestored,
}: {
  qrId: string
  versions: DetailPayload['versions']
  onRestored: () => void
}) {
  const [busyId, setBusyId] = useState<string | null>(null)

  if (versions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="size-4" aria-hidden /> Profile versions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-ink-soft">No edits recorded yet. Every profile change creates a restorable version.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="size-4" aria-hidden /> Profile versions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {versions.map((v) => {
            const snap = safeJsonParse<Record<string, unknown>>(v.snapshot, {})
            return (
              <li key={v.id} className="rounded-xl border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Version {v.version} - {v.note ?? 'Profile updated'}
                    </p>
                    <p className="text-xs text-ink-soft">{fmtDateTime(v.createdAt)}</p>
                  </div>
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={busyId === v.id}
                    onClick={async () => {
                      setBusyId(v.id)
                      try {
                        await apiPatch(`/api/qrs/${qrId}`, {
                          ...(snap as Record<string, string | boolean | undefined>),
                          note: `Restored version ${v.version}`,
                        })
                        toast.success(`Restored version ${v.version}`)
                        onRestored()
                      } catch (e) {
                        showErr(e)
                      } finally {
                        setBusyId(null)
                      }
                    }}
                  >
                    Restore this version
                  </Button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(snap)
                    .filter(([, val]) => val !== null && val !== '' && val !== undefined)
                    .map(([k, val]) => (
                      <Chip key={k} tone="neutral">
                        {k}: {typeof val === 'boolean' ? (val ? 'on' : 'off') : String(val).slice(0, 24)}
                      </Chip>
                    ))}
                </div>
              </li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}
