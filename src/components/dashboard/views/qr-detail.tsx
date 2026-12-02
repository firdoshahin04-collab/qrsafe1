'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, apiPost, useApi, authDownload } from '@/lib/use-api'
import { getPurpose, permissionRows, baseFieldValue, type PermissionRow } from '@/lib/purposes'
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
import { Reveal, Reveal3D, RevealSide } from '@/components/shared/reveal'
import { FloatingOrbs } from '@/components/shared/app-fx'
import type { DashboardNav } from '../types'
import {
  ArrowLeft,
  Ban,
  BadgeCheck,
  Check,
  Download,
  Eye,
  EyeOff,
  HeartPulse,
  History,
  Info,
  MapPin,
  PauseCircle,
  Phone,
  PlayCircle,
  Plus,
  ScanLine,
  ShieldCheck,
  Sparkles,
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
  photo: string | null
  privateNotes: string | null
  privateMeta: string | null
  publicMeta: string | null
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

const SECTION_ICON: Record<string, typeof Info> = {
  identity: BadgeCheck,
  details: Info,
  contact: Phone,
  situation: MapPin,
  medical: HeartPulse,
  extra: Sparkles,
}

export default function QrDetailView({ qrId, nav }: { qrId: string; nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<DetailPayload>(`/api/qrs/${qrId}`)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [downloadBusy, setDownloadBusy] = useState(false)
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
            <RevealSide direction="left">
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
            </RevealSide>
            <RevealSide direction="right" delay={0.08}>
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
            </RevealSide>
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
          <Reveal3D delay={0.05}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Lifecycle controls</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button
                  className="liquid-btn liquid-btn-primary h-11"
                  disabled={busy || qr.status === 'ACTIVE' || qr.status === 'REVOKED'}
                  onClick={() => doStatus('activate')}
                >
                  <PlayCircle className="size-4" aria-hidden /> Activate
                </Button>
                <Button
                  variant="outline"
                  className="liquid-btn liquid-btn-ghost h-11"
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
          </Reveal3D>
          <Reveal3D delay={0.1}>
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
          </Reveal3D>
        </TabsContent>

        {/* SCANS */}
        <TabsContent value="scans" className="mt-4">
          <Reveal3D>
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
          </Reveal3D>
        </TabsContent>

        {/* HISTORY / VERSIONS */}
        <TabsContent value="history" className="mt-4">
          <VersionsTab qrId={qr.id} versions={data.versions} onRestored={refresh} />
        </TabsContent>

        {/* DOWNLOAD */}
        <TabsContent value="download" className="mt-4">
          <Reveal3D>
            <div className="relative">
              <FloatingOrbs count={6} />
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Download your code</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-ink-soft">
                    Print it, stick it on the item, or embed it anywhere. The code never changes - only what it reveals does.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {/* Busy guards: double-clicking used to fire the fetch twice
                        and save the file twice. */}
                    <Button
                      className="liquid-btn liquid-btn-primary h-11"
                      disabled={downloadBusy}
                      onClick={() => {
                        setDownloadBusy(true)
                        void authDownload(`/api/qrs/${qr.id}/download?format=png`, `qrsafe-${qr.ref}.png`)
                          .then(() => toast.success('PNG downloaded'))
                          .catch(showErr)
                          .finally(() => setDownloadBusy(false))
                      }}
                    >
                      <Download className="size-4" aria-hidden /> PNG (print quality)
                    </Button>
                    <Button
                      variant="outline"
                      className="liquid-btn liquid-btn-ghost h-11"
                      disabled={downloadBusy}
                      onClick={() => {
                        setDownloadBusy(true)
                        void authDownload(`/api/qrs/${qr.id}/download?format=svg`, `qrsafe-${qr.ref}.svg`)
                          .then(() => toast.success('SVG downloaded'))
                          .catch(showErr)
                          .finally(() => setDownloadBusy(false))
                      }}
                    >
                      <Download className="size-4" aria-hidden /> SVG (vector)
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Reveal3D>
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
    <Reveal3D delay={0.05}>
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
              className="liquid-btn liquid-btn-ghost h-11"
              onClick={() => setMetaRows((rows) => [...rows, { key: '', value: '' }])}
            >
              <Plus className="size-4" aria-hidden /> Add key-value pair
            </Button>
          </div>
        </div>

        <div className="flex justify-end">
          <Button className="liquid-btn liquid-btn-primary h-11" onClick={save} disabled={busy}>
            {busy ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </CardContent>
      </Card>
    </Reveal3D>
  )
}

/* ------------------------------------------------------------------ */
/* Public profile tab                                                  */
/* ------------------------------------------------------------------ */

function PublicProfileTab({ qr, onSaved }: { qr: QrFull; onSaved: () => void }) {
  const [publicName, setPublicName] = useState(qr.publicName ?? '')
  const [publicInstructions, setPublicInstructions] = useState(qr.publicInstructions ?? '')
  const purpose = getPurpose(qr.purpose)
  const [metaValues, setMetaValues] = useState<Record<string, string>>(() =>
    safeJsonParse<Record<string, string>>(qr.publicMeta, {}),
  )
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      await apiPatch(`/api/qrs/${qr.id}`, {
        publicName: publicName.trim(),
        publicInstructions: publicInstructions.trim(),
        publicMeta: JSON.stringify(metaValues),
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
    <Reveal3D delay={0.05}>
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

        {purpose ? (
          <div className="space-y-3">
            <SectionTitle>Detail fields ({purpose.label})</SectionTitle>
            <p className="text-xs text-ink-soft">
              These values appear on the scan page in neat sections. Visibility of every field is controlled in the
              Privacy tab.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {purpose.fields.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  {f.kind === 'textarea' ? (
                    <Textarea
                      value={metaValues[f.key] ?? ''}
                      onChange={(e) => setMetaValues((m) => ({ ...m, [f.key]: e.target.value }))}
                      rows={2}
                      maxLength={f.maxLength ?? 400}
                      placeholder={f.placeholder}
                    />
                  ) : (
                    <Input
                      value={metaValues[f.key] ?? ''}
                      onChange={(e) => setMetaValues((m) => ({ ...m, [f.key]: e.target.value }))}
                      className="h-11"
                      maxLength={f.maxLength ?? 120}
                      placeholder={f.placeholder}
                      inputMode={f.kind === 'tel' ? 'tel' : undefined}
                    />
                  )}
                </Field>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button className="liquid-btn liquid-btn-primary h-11" onClick={save} disabled={busy}>
            {busy ? 'Saving...' : 'Save public profile'}
          </Button>
        </div>
      </CardContent>
      </Card>
    </Reveal3D>
  )
}

/* ------------------------------------------------------------------ */
/* Privacy tab                                                         */
/* ------------------------------------------------------------------ */

function PrivacyTab({ qr, onSaved }: { qr: QrFull; onSaved: () => void }) {
  const purpose = getPurpose(qr.purpose)
  const rows: PermissionRow[] = useMemo(() => (purpose ? permissionRows(purpose) : []), [purpose])

  const metaValues = useMemo(() => safeJsonParse<Record<string, string>>(qr.publicMeta, {}), [qr.publicMeta])

  const valueFor = (row: PermissionRow): string | null => {
    if (row.isBase) {
      const v = baseFieldValue(
        {
          publicName: qr.publicName,
          description: qr.description,
          publicInstructions: qr.publicInstructions,
          photo: qr.photo ?? null,
          medicalAlert: qr.medicalAlert,
          category: qr.category,
        },
        row.key,
      )
      if (row.key === 'photo') return v ? '(photo added)' : null
      return v && v.trim() ? v : null
    }
    const v = metaValues[row.key]
    return v && v.trim() ? v : null
  }

  const initialVis = useMemo(() => {
    const vis = safeJsonParse<Record<string, boolean>>(qr.fieldVisibility, {})
    return { language: true, category: true, ...vis }
  }, [qr.fieldVisibility])

  const [vis, setVis] = useState<Record<string, boolean>>(initialVis)
  const [actions, setActions] = useState<Record<string, boolean>>(() => ({
    secureMessage: true,
    foundReport: true,
    revealPhone: false,
    showContacts: true,
    ...safeJsonParse<Record<string, boolean>>(qr.contactActions, {}),
  }))
  const [medicalAlert, setMedicalAlert] = useState(qr.medicalAlert ?? '')
  const [medicalAlertOn, setMedicalAlertOn] = useState(qr.medicalAlertOn)
  const [consent, setConsent] = useState(qr.medicalAlertOn)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setVis(initialVis)
  }, [initialVis])

  const visibleCount = rows.filter((r) => vis[r.key] === true && valueFor(r)).length
  const filledCount = rows.filter((r) => valueFor(r)).length

  const applyPreset = (preset: 'minimal' | 'balanced' | 'open' | 'emergency') => {
    if (!purpose) return
    const next: Record<string, boolean> = {}
    for (const r of rows) {
      const filled = !!valueFor(r)
      if (r.isBase) {
        next[r.key] =
          preset === 'minimal' ? r.key === 'publicName' || r.key === 'category'
          : preset === 'open' ? filled
          : preset === 'emergency' ? ['publicName', 'category', 'instructions', 'medicalAlert'].includes(r.key) && filled
          : ['publicName', 'category', 'instructions'].includes(r.key) && filled
      } else {
        if (preset === 'minimal') next[r.key] = false
        else if (preset === 'open') next[r.key] = filled
        else if (preset === 'emergency') next[r.key] = filled && !r.sensitive
        else next[r.key] = filled && !r.sensitive && ['identity', 'contact', 'situation'].includes(r.section)
      }
    }
    if (preset === 'minimal' || preset === 'balanced') next.category = true
    setVis(next)
    if (preset === 'emergency') setActions((a) => ({ ...a, showContacts: true }))
  }

  const setSection = (sectionKey: string, on: boolean) => {
    const keys = rows.filter((r) => r.section === sectionKey && valueFor(r)).map((r) => r.key)
    setVis((v) => {
      const next = { ...v }
      for (const k of keys) next[k] = on
      return next
    })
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
        note: 'Scanner permissions updated',
      })
      toast.success('Scanner permissions saved')
      onSaved()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const PRESET_CARDS: Array<{ id: 'minimal' | 'balanced' | 'open' | 'emergency'; label: string; desc: string }> = [
    { id: 'minimal', label: 'Maximum privacy', desc: 'Only the headline + category. Everything else hidden.' },
    { id: 'balanced', label: 'Balanced', desc: 'Identity, contact and situation fields you filled. Sensitive facts stay hidden.' },
    { id: 'open', label: 'Fully open', desc: 'Everything you filled is visible. Great for visiting cards and pet tags.' },
    { id: 'emergency', label: 'Emergency essentials', desc: 'Identity, contacts, instructions and approved medical alert.' },
  ]

  const ACTION_ROWS: Array<{ key: string; label: string; desc?: string; risk?: boolean }> = [
    { key: 'secureMessage', label: 'Secure messaging', desc: 'Finders can message you inside QRSafe - your number stays private.' },
    { key: 'foundReport', label: 'Found reports', desc: 'Finders can file a structured found report with photo and location.' },
    { key: 'showContacts', label: 'Show emergency contact list', desc: 'Displays the tap-to-call contact cards on the scan page.' },
    { key: 'revealPhone', label: 'Reveal phone numbers fully', desc: 'Otherwise numbers stay partially masked (xxxxxx123).', risk: true },
  ]

  const sectionKeys = purpose ? purpose.sections.map((s) => s.key) : []

  return (
    <div className="space-y-4">
      {/* Summary strip */}
      <Reveal>
        <Card className="border-accent/40 bg-accent/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <ShieldCheck className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  {visibleCount} of {filledCount} filled fields visible to scanners
                </p>
                <p className="text-xs text-ink-soft">
                  Full control, exactly like card controls in your banking app - flip any switch below.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_CARDS.map((p) => (
                <Button key={p.id} variant="outline" size="sm" className="h-9" onClick={() => applyPreset(p.id)}>
                  {p.label}
                  <span className="sr-only">, {p.desc}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </Reveal>

      {/* Field groups */}
      {sectionKeys.map((sectionKey, idx) => {
        const sec = purpose?.sections.find((s) => s.key === sectionKey)
        if (!sec) return null
        const secRows = rows.filter((r) => r.section === sectionKey)
        const filledRows = secRows.filter((r) => valueFor(r))
        if (filledRows.length === 0) return null
        const onCount = filledRows.filter((r) => vis[r.key] === true).length
        const SecIcon = SECTION_ICON[sectionKey] ?? Info
        return (
          <Reveal3D key={sectionKey} delay={0.05 * Math.min(idx, 6)}>
            <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                    <SecIcon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <CardTitle className="text-sm">{sec.label}</CardTitle>
                    <p className="text-xs text-ink-soft">
                      {onCount} of {filledRows.length} visible{sec.description ? ` - ${sec.description}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-9" onClick={() => setSection(sectionKey, true)} aria-label={`Show all ${sec.label} fields`}>
                    <Eye className="size-3.5" aria-hidden /> All
                  </Button>
                  <Button variant="ghost" size="sm" className="h-9" onClick={() => setSection(sectionKey, false)} aria-label={`Hide all ${sec.label} fields`}>
                    <EyeOff className="size-3.5" aria-hidden /> None
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-0.5">
              {filledRows.map((row) => {
                const value = valueFor(row)
                const shown = vis[row.key] === true
                return (
                  <div
                    key={row.key}
                    className={
                      'flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 ' + (shown ? 'bg-accent/5' : '')
                    }
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">
                        {row.label}
                        {row.sensitive ? (
                          <span className="rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-600">
                            sensitive
                          </span>
                        ) : null}
                        {!value ? (
                          <span className="rounded-full border border-line bg-secondary px-1.5 py-0.5 text-[10px] text-ink-soft">
                            not filled
                          </span>
                        ) : null}
                      </p>
                      {value ? (
                        <p className={'mt-0.5 truncate text-xs ' + (shown ? 'text-ink-soft' : 'text-ink-soft/60')}>
                          {value.length > 90 ? value.slice(0, 90) + '...' : value}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-ink-soft/60">
                          Fill this in the Public profile tab, then switch it on here.
                        </p>
                      )}
                    </div>
                    <Switch
                      checked={shown}
                      onCheckedChange={(v) => setVis((s) => ({ ...s, [row.key]: v }))}
                      aria-label={`${shown ? 'Hide' : 'Show'} ${row.label}`}
                    />
                  </div>
                )
              })}
            </CardContent>
            </Card>
          </Reveal3D>
        )
      })}

      {/* Contact / finder actions */}
      <Reveal3D delay={0.05}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Finder actions</CardTitle>
            <p className="text-xs text-ink-soft">What the person who scans is allowed to do.</p>
          </CardHeader>
          <CardContent className="space-y-0.5">
            {ACTION_ROWS.filter((a) => (qr.purpose === 'EMERGENCY' ? a.key !== 'foundReport' : a.key !== 'showContacts')).map((a) => (
              <div key={a.key} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{a.label}</p>
                  {a.desc ? (
                    <p className={'mt-0.5 text-xs ' + (a.risk ? 'text-amber-700' : 'text-ink-soft')}>{a.desc}</p>
                  ) : null}
                </div>
                <Switch
                  checked={actions[a.key] !== false}
                  onCheckedChange={(v) => setActions((s) => ({ ...s, [a.key]: v }))}
                  aria-label={`Toggle ${a.label}`}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </Reveal3D>

      {/* Medical alert (emergency purpose only) */}
      {qr.purpose === 'EMERGENCY' ? (
        <Reveal3D delay={0.1}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Medical alert banner</CardTitle>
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
        </Reveal3D>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-ink-soft">Changes apply instantly to every future scan - printed QRs never change.</p>
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={save} disabled={busy}>
          <Check className="size-4" aria-hidden /> {busy ? 'Saving...' : 'Save permissions'}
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
      <Reveal3D delay={0.05}>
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
      </Reveal3D>
    )
  }

  return (
    <Reveal3D delay={0.05}>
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
    </Reveal3D>
  )
}
