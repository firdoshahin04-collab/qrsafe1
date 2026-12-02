'use client'

import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { toast } from 'sonner'
import { apiPatch, apiPost, useApi, authDownload } from '@/lib/use-api'
import { PURPOSES, getPurpose, VISIBILITY_PRESETS, type PurposeDef, type FieldDef } from '@/lib/purposes'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent } from '@/components/ui/card'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { PageHeader, PURPOSE_META, Chip, Field, ListSkeleton, ErrorPanel, showErr, timeAgo } from '../ui'
import { OpenPreviewButton } from './preview-dialog'
import { Reveal, RevealSide, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import { Float3D } from '@/components/shared/scroll-3d'
import type { DashboardNav } from '../types'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Car,
  CheckCircle2,
  Download,
  FolderInput,
  Info,
  Luggage,
  MapPin,
  MoreVertical,
  PackageSearch,
  PauseCircle,
  PawPrint,
  Phone,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Siren,
  Sparkles,
  Trash2,
  Undo2,
  UserRound,
  HeartPulse,
  XCircle,
} from 'lucide-react'

interface QrRow {
  id: string
  ref: string
  purpose: string
  name: string
  category: string
  status: string
  theme: string
  accent: string
  publicName: string | null
  publicInstructions: string | null
  lastScanAt: string | null
  createdAt: string
  collectionId: string | null
  collection: { id: string; name: string } | null
  item: { id: string; state: string; name: string } | null
}

interface QrsPayload {
  qrs: QrRow[]
}
interface CollectionsPayload {
  collections: Array<{ id: string; name: string; qrCount: number }>
}

/** Purpose -> icon map (client side rendering). */
const PURPOSE_ICON: Record<string, typeof PackageSearch> = {
  LOST_ITEM: PackageSearch,
  LUGGAGE: Luggage,
  PET: PawPrint,
  VEHICLE: Car,
  EMERGENCY: Siren,
  PERSONAL: UserRound,
}

const SECTION_ICON: Record<string, typeof Info> = {
  identity: BadgeCheck,
  details: Info,
  contact: Phone,
  situation: MapPin,
  medical: HeartPulse,
  extra: Sparkles,
}

const THEME_OPTIONS = [
  { value: 'minimal', label: 'Minimal' },
  { value: 'professional', label: 'Professional' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'accessible', label: 'Accessible' },
  { value: 'high_contrast', label: 'High contrast' },
]

const ACCENT_SWATCHES = ['#12B8A6', '#F59E0B', '#EF4444', '#8B5CF6', '#0EA5A0', '#3B82F6', '#E11D48', '#16A34A']

export default function QrsView({
  nav,
  initialQuery = '',
  initialAction,
}: {
  nav: DashboardNav
  initialQuery?: string
  initialAction?: 'create'
}) {
  const [q, setQ] = useState(initialQuery)
  const [status, setStatus] = useState('all')
  const [purpose, setPurpose] = useState('all')
  const [sort, setSort] = useState('recent')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [createOpen, setCreateOpen] = useState(initialAction === 'create')
  const [revokeTarget, setRevokeTarget] = useState<QrRow | null>(null)
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  // Debounced search: typing must not fire an API request per keystroke.
  const [debouncedQ, setDebouncedQ] = useState(initialQuery)
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q), 300)
    return () => window.clearTimeout(t)
  }, [q])

  const url = useMemo(() => {
    const params = new URLSearchParams()
    if (debouncedQ.trim()) params.set('q', debouncedQ.trim())
    if (status !== 'all') params.set('status', status)
    if (purpose !== 'all') params.set('purpose', purpose)
    params.set('sort', sort)
    return `/api/qrs?${params.toString()}`
  }, [debouncedQ, status, purpose, sort])

  const { data, error, loading, refresh } = useApi<QrsPayload>(url)
  // Selection must follow the FILTERED list: when the query/status changes,
  // invisible rows previously stayed selected and the bulk bar kept acting
  // on identities that were no longer on screen.
  useEffect(() => {
    setSelected(new Set())
  }, [url])
  const collections = useApi<CollectionsPayload>('/api/collections')
  const qrs = data?.qrs ?? []

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const allSelected = qrs.length > 0 && qrs.every((r) => selected.has(r.id))

  const [downloadBusyId, setDownloadBusyId] = useState<string | null>(null)
  const downloadQr = async (qr: QrRow, format: 'png' | 'svg') => {
    if (downloadBusyId) return
    setDownloadBusyId(qr.id + format)
    try {
      await authDownload(`/api/qrs/${qr.id}/download?format=${format}`, `qrsafe-${qr.ref}.${format}`)
      toast.success(`${format.toUpperCase()} downloaded`)
    } catch (e) {
      showErr(e)
    } finally {
      setDownloadBusyId(null)
    }
  }

  const setStatusAction = async (qr: QrRow, action: 'activate' | 'pause') => {
    setBusyId(qr.id)
    try {
      await apiPost(`/api/qrs/${qr.id}/status`, { action })
      toast.success(action === 'activate' ? `"${qr.name}" is active` : `"${qr.name}" paused`)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const confirmRevoke = async () => {
    if (!revokeTarget) return
    setBusyId(revokeTarget.id)
    try {
      await apiPost(`/api/qrs/${revokeTarget.id}/status`, { action: 'revoke' })
      toast.success(`"${revokeTarget.name}" permanently revoked`)
      setRevokeTarget(null)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const markItemState = async (qr: QrRow, state: 'LOST' | 'RECOVERED') => {
    if (!qr.item) return
    setBusyId(qr.id)
    try {
      await apiPatch('/api/items', { id: qr.item.id, state })
      toast.success(state === 'LOST' ? `"${qr.item.name}" marked lost` : `"${qr.item.name}" marked recovered`)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const runBulk = async (action: 'pause' | 'activate') => {
    setBulkBusy(true)
    try {
      const res = await apiPost<{ processed: number; skipped: number }>('/api/bulk', {
        ids: Array.from(selected),
        action,
      })
      toast.success(`${res.processed} updated, ${res.skipped} skipped`)
      setSelected(new Set())
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBulkBusy(false)
    }
  }

  const runBulkMove = async (collectionId: string) => {
    setBulkBusy(true)
    try {
      const res = await apiPost<{ processed: number; skipped: number }>('/api/bulk', {
        ids: Array.from(selected),
        action: 'move_collection',
        collectionId,
      })
      toast.success(`${res.processed} moved, ${res.skipped} skipped`)
      setBulkMoveOpen(false)
      setSelected(new Set())
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBulkBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="QR identities" description="Every scannable identity you own, with full lifecycle control.">
        <Float3D y={6} className="hidden sm:block">
          <span
            aria-hidden
            className="glass-chip neon-teal flex h-11 w-11 items-center justify-center rounded-xl text-brand"
          >
            <Sparkles className="size-5" aria-hidden />
          </span>
        </Float3D>
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden /> Create QR
        </Button>
      </PageHeader>

      {/* Filters */}
      <RevealSide direction="left" delay={0.05} distance={44}>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, ref..."
            aria-label="Search QR identities"
            className="h-11 pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status" className="h-11 w-[150px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="PAUSED">Paused</SelectItem>
            <SelectItem value="AWAITING_ACTIVATION">Awaiting activation</SelectItem>
            <SelectItem value="REVOKED">Revoked</SelectItem>
          </SelectContent>
        </Select>
        <Select value={purpose} onValueChange={setPurpose}>
          <SelectTrigger aria-label="Filter by purpose" className="h-11 w-[160px]">
            <SelectValue placeholder="Purpose" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All purposes</SelectItem>
            {PURPOSES.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label="Sort identities" className="h-11 w-[160px]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Newest first</SelectItem>
            <SelectItem value="name">Name A-Z</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Refresh list" onClick={refresh}>
          <RefreshCw className="size-4" aria-hidden />
        </Button>
      </div>
      </RevealSide>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading && !data ? (
        <Reveal y={14}>
          <ListSkeleton rows={4} />
        </Reveal>
      ) : qrs.length === 0 ? (
        <Reveal y={14}>
        <EmptyState
          icon={<PackageSearch className="size-5" aria-hidden />}
          title={q || status !== 'all' || purpose !== 'all' ? 'No identities match these filters' : 'No QR identities yet'}
          description={
            q || status !== 'all' || purpose !== 'all'
              ? 'Try clearing the search or filters above.'
              : 'Create your first QR identity - pick your need, fill the detailed form, and get a scannable code in under two minutes.'
          }
          action={
            q || status !== 'all' || purpose !== 'all' ? (
              <Button
                variant="outline"
                className="liquid-btn liquid-btn-ghost h-11"
                onClick={() => {
                  setQ('')
                  setStatus('all')
                  setPurpose('all')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" aria-hidden /> Create your first QR
              </Button>
            )
          }
        />
        </Reveal>
      ) : (
        <>
          {/* Select-all row */}
          <div className="mb-3 flex items-center gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-soft">
              <Checkbox
                checked={allSelected ? true : selected.size > 0 ? 'indeterminate' : false}
                aria-label="Select all visible identities"
                onCheckedChange={(v) => setSelected(v === true ? new Set(qrs.map((r) => r.id)) : new Set())}
              />
              Select all ({qrs.length})
            </label>
          </div>

          <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {qrs.map((qr) => {
              const meta = PURPOSE_META[qr.purpose]
              const Icon = PURPOSE_ICON[qr.purpose] ?? meta?.Icon ?? PackageSearch
              return (
                <StaggerItem key={qr.id} className="h-full">
                  <Tilt3D max={5} className="h-full rounded-xl">
                    <Card className="card-lift h-full overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={selected.has(qr.id)}
                          onCheckedChange={() => toggleSelect(qr.id)}
                          aria-label={`Select ${qr.name}`}
                          className="mt-1"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                              <Icon className="size-4" aria-hidden />
                            </span>
                            <button
                              type="button"
                              onClick={() => nav.openQr(qr.id)}
                              className="truncate text-left text-sm font-semibold text-ink hover:text-brand hover:underline"
                            >
                              {qr.name}
                            </button>
                          </div>
                          <p className="mt-1.5 font-mono text-xs text-ink-soft">{qr.ref}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={qr.status} />
                            <Chip>{qr.category}</Chip>
                            {meta ? <Chip tone="brand">{meta.label}</Chip> : null}
                          </div>
                          <div className="mt-2 space-y-0.5 text-xs text-ink-soft">
                            {qr.collection ? <p>Collection: {qr.collection.name}</p> : null}
                            {qr.item ? <p>Item: {qr.item.name}</p> : null}
                            <p>Last scan: {timeAgo(qr.lastScanAt)}</p>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-11 w-11 shrink-0"
                              aria-label={`Actions for ${qr.name}`}
                              disabled={busyId === qr.id}
                            >
                              <MoreVertical className="size-4" aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-60 rounded-xl">
                            <DropdownMenuItem onClick={() => nav.openQr(qr.id)}>Open detail</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => void downloadQr(qr, 'png')}>
                              <Download className="size-4" aria-hidden /> Download PNG
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => void downloadQr(qr, 'svg')}>
                              <Download className="size-4" aria-hidden /> Download SVG
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setStatusAction(qr, qr.status === 'ACTIVE' ? 'pause' : 'activate')}
                              disabled={qr.status === 'REVOKED'}
                            >
                              {qr.status === 'ACTIVE' ? (
                                <>
                                  <PauseCircle className="size-4" aria-hidden /> Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="size-4" aria-hidden /> Activate
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setRevokeTarget(qr)}
                              disabled={qr.status === 'REVOKED'}
                              variant="destructive"
                            >
                              <XCircle className="size-4" aria-hidden /> Revoke permanently
                            </DropdownMenuItem>
                            {qr.item ? (
                              <DropdownMenuItem
                                onClick={() => markItemState(qr, qr.item?.state === 'LOST' ? 'RECOVERED' : 'LOST')}
                              >
                                {qr.item.state === 'LOST' ? (
                                  <>
                                    <Undo2 className="size-4" aria-hidden /> Mark recovered
                                  </>
                                ) : (
                                  <>
                                    <PackageSearch className="size-4" aria-hidden /> Mark lost
                                  </>
                                )}
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="mt-3 border-t border-line pt-3">
                        <OpenPreviewButton qrId={qr.id} qrName={qr.name} className="h-11 w-full text-xs" />
                      </div>
                    </CardContent>
                  </Card>
                  </Tilt3D>
                </StaggerItem>
              )
            })}
          </Stagger>
        </>
      )}

      {/* Bulk action bar */}
      {selected.size > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 py-3 backdrop-blur lg:pl-[17.5rem]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink">{selected.size} selected</span>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" disabled={bulkBusy} onClick={() => runBulk('pause')}>
              <PauseCircle className="size-4" aria-hidden /> Pause
            </Button>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" disabled={bulkBusy} onClick={() => runBulk('activate')}>
              <PlayCircle className="size-4" aria-hidden /> Activate
            </Button>
            <Button
              variant="outline"
              className="liquid-btn liquid-btn-ghost h-11"
              disabled={bulkBusy}
              onClick={() => setBulkMoveOpen(true)}
            >
              <FolderInput className="size-4" aria-hidden /> Move to collection
            </Button>
            <Button variant="ghost" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setSelected(new Set())}>
              Clear selection
            </Button>
          </div>
        </div>
      ) : null}

      <CreateQrWizard
        open={createOpen}
        onOpenChange={setCreateOpen}
        collections={collections.data?.collections ?? []}
        onCreated={() => {
          refresh()
          collections.refresh()
        }}
      />

      {/* Revoke confirmation */}
      <AlertDialog open={!!revokeTarget} onOpenChange={(v) => !v && setRevokeTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke &quot;{revokeTarget?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  Revoking <strong>permanently disables this QR</strong>. Old codes never work again - anyone
                  scanning this physical code will only see an &quot;identity revoked&quot; notice.
                </p>
                <p>This cannot be undone. If you only want a temporary break, pause it instead.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={(e) => {
                e.preventDefault()
                confirmRevoke()
              }}
            >
              Revoke permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk move dialog */}
      <Dialog open={bulkMoveOpen} onOpenChange={setBulkMoveOpen}>
        <DialogContent className="rounded-2xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Move {selected.size} identities</DialogTitle>
            <DialogDescription>
              They will all be moved into the collection you pick. Nothing else changes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(collections.data?.collections ?? []).length === 0 ? (
              <p className="text-sm text-ink-soft">
                You have no collections yet. Create one first from the Collections page.
              </p>
            ) : (
              collections.data?.collections.map((c) => (
                <Button
                  key={c.id}
                  variant="outline"
                  className="liquid-btn liquid-btn-ghost h-11 w-full justify-between"
                  disabled={bulkBusy}
                  onClick={() => runBulkMove(c.id)}
                >
                  {c.name}
                  <span className="text-xs text-ink-soft">{c.qrCount} QRs</span>
                </Button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* CREATE WIZARD - pick need -> detailed form -> privacy -> QR ready    */
/* ------------------------------------------------------------------ */

interface ContactRow {
  name: string
  phone: string
  relation: string
}

function CreateQrWizard({
  open,
  onOpenChange,
  collections,
  onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  collections: Array<{ id: string; name: string }>
  onCreated: () => void
}) {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0)
  const [purpose, setPurpose] = useState<PurposeDef | null>(null)

  // Private bookkeeping
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [collectionId, setCollectionId] = useState('none')

  // Public base fields
  const [publicName, setPublicName] = useState('')
  const [description, setDescription] = useState('')
  const [instructions, setInstructions] = useState('')
  const [medicalAlert, setMedicalAlert] = useState('')

  // Detailed per-purpose fields
  const [values, setValues] = useState<Record<string, string>>({})
  const [contacts, setContacts] = useState<ContactRow[]>([{ name: '', phone: '', relation: '' }])

  // Privacy + look
  const [preset, setPreset] = useState('balanced')
  const [theme, setTheme] = useState('minimal')
  const [accent, setAccent] = useState('#12B8A6')
  const [activate, setActivate] = useState(true)
  const [busy, setBusy] = useState(false)

  // Ready step
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [scanUrl, setScanUrl] = useState('')
  const [createdRef, setCreatedRef] = useState('')

  const reset = () => {
    setStep(0)
    setPurpose(null)
    setName('')
    setCategory('')
    setCollectionId('none')
    setPublicName('')
    setDescription('')
    setInstructions('')
    setMedicalAlert('')
    setValues({})
    setContacts([{ name: '', phone: '', relation: '' }])
    setPreset('balanced')
    setTheme('minimal')
    setAccent('#12B8A6')
    setActivate(true)
    setQrDataUrl('')
    setScanUrl('')
    setCreatedRef('')
  }

  useEffect(() => {
    if (open) reset()
  }, [open])

  const choosePurpose = (p: PurposeDef) => {
    setPurpose(p)
    setCategory(p.categories[0])
    setTheme(p.defaultTheme)
    setAccent(p.defaultAccent)
    setStep(1)
  }

  const setVal = (key: string, v: string) => setValues((prev) => ({ ...prev, [key]: v }))

  const sectionsOf = (p: PurposeDef): string[] => Array.from(new Set([...p.baseFields.map((b) => b.section), ...p.fields.map((f) => f.section)]))

  const canProceedForm = purpose && name.trim().length >= 2

  const submit = async () => {
    if (!purpose) return
    setBusy(true)
    try {
      const cleanContacts = purpose.id === 'EMERGENCY'
        ? contacts.filter((c) => c.name.trim() && c.phone.trim()).slice(0, 5)
        : undefined
      const res = await apiPost<{ qr: QrRow; rawToken: string }>('/api/qrs', {
        purpose: purpose.id,
        name: name.trim(),
        category,
        publicName: (publicName || name).trim(),
        description: description.trim(),
        publicInstructions: instructions.trim(),
        medicalAlert: purpose.id === 'EMERGENCY' ? medicalAlert.trim() : '',
        collectionId: collectionId === 'none' ? '' : collectionId,
        publicMeta: values,
        contacts: cleanContacts,
        preset,
        theme,
        accent,
        activate,
      })
      const url = `${window.location.origin}/?scan=${res.rawToken}`
      const dataUrl = await QRCode.toDataURL(url, {
        width: 720,
        margin: 2,
        color: { dark: '#101B2B', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      })
      setScanUrl(url)
      setQrDataUrl(dataUrl)
      setCreatedRef(res.qr.ref)
      setStep(3)
      onCreated()
      toast.success(`QR identity created (${res.qr.ref})`)
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const download = async (format: 'png' | 'svg') => {
    if (!qrDataUrl || !createdRef) return
    if (format === 'png') {
      const a = document.createElement('a')
      a.href = qrDataUrl
      a.download = `qrsafe-${createdRef}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      toast.success('PNG downloaded')
      return
    }
    try {
      const svg = await QRCode.toString(scanUrl, { type: 'svg', margin: 2, color: { dark: '#101B2B', light: '#FFFFFF' }, width: 512 })
      const blob = new Blob([svg], { type: 'image/svg+xml' })
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `qrsafe-${createdRef}.svg`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000)
      toast.success('SVG downloaded')
    } catch {
      toast.error('Could not build the SVG')
    }
  }

  const stepLabels = ['Need', 'Details', 'Privacy', 'Done']

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-2xl thin-scroll">
        <DialogHeader>
          <DialogTitle className="font-display">
            {step === 3 ? 'Your QR is ready' : 'Create a QR identity'}
          </DialogTitle>
          <DialogDescription>
            {step === 0 && 'What do you need this QR code for? Pick a need and we will build the right detailed form for you.'}
            {step === 1 && purpose && `Tell us everything about it - you control later exactly what scanners can see.`}
            {step === 2 && 'Choose what scanners may see and how your scan page looks.'}
            {step === 3 && 'Anyone who scans this code lands on your QRSafe scan page with the information you approved.'}
          </DialogDescription>
        </DialogHeader>

        {/* Progress dots */}
        {step < 3 ? (
          <div className="flex items-center gap-2" aria-label={`Step ${step + 1} of 3`}>
            {stepLabels.slice(0, 3).map((label, i) => (
              <div key={label} className="flex flex-1 items-center gap-2">
                <span
                  className={
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ' +
                    (i < step
                      ? 'bg-accent text-accent-foreground'
                      : i === step
                        ? 'border-2 border-accent text-accent'
                        : 'border border-line text-ink-soft')
                  }
                >
                  {i + 1}
                </span>
                <span className={'text-xs font-medium ' + (i === step ? 'text-ink' : 'text-ink-soft')}>{label}</span>
                {i < 2 ? <span className="h-px flex-1 bg-line" /> : null}
              </div>
            ))}
          </div>
        ) : null}

        {/* STEP 0 - pick the need */}
        {step === 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {PURPOSES.map((p) => {
              const Icon = PURPOSE_ICON[p.id] ?? PackageSearch
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choosePurpose(p)}
                  className="group flex flex-col items-start gap-2 rounded-xl border border-line bg-card p-4 text-left transition-all hover:border-accent hover:shadow-md focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-ink">{p.label}</span>
                  <span className="text-xs leading-relaxed text-ink-soft">{p.tagline}</span>
                </button>
              )
            })}
          </div>
        ) : null}

        {/* STEP 1 - the very detailed form */}
        {step === 1 && purpose ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-line bg-secondary/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Selected need</p>
              <p className="mt-1 text-sm font-semibold text-ink">{purpose.label}</p>
              <ul className="mt-1.5 space-y-1">
                {purpose.wizardBlurb.map((b) => (
                  <li key={b} className="flex items-start gap-1.5 text-xs text-ink-soft">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* Private bookkeeping */}
            <div className="space-y-4">
              <SectionHeading icon={ShieldCheck} title="Private setup" hint="Only you see this - never shown to scanners." />
              <Field label="Private name" hint="How this identity is listed in YOUR dashboard.">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={purpose.id === 'EMERGENCY' ? 'e.g. Dad emergency card' : 'e.g. Blue backpack'} className="h-11" maxLength={80} />
              </Field>
              <Field label="Category">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-11 w-full" aria-label="Category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {purpose.categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Collection" hint="Optional grouping for your dashboard.">
                <Select value={collectionId} onValueChange={setCollectionId}>
                  <SelectTrigger className="h-11 w-full" aria-label="Collection">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No collection</SelectItem>
                    {collections.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {/* Detailed public sections */}
            {sectionsOf(purpose).map((sectionKey) => {
              const sec = purpose.sections.find((s) => s.key === sectionKey)
              const SecIcon = SECTION_ICON[sectionKey] ?? Info
              const baseFields = purpose.baseFields.filter((b) => b.section === sectionKey && b.key !== 'category' && b.key !== 'photo')
              const customFields = purpose.fields.filter((f) => f.section === sectionKey)
              if (baseFields.length === 0 && customFields.length === 0) return null
              return (
                <div key={sectionKey} className="space-y-4">
                  <SectionHeading
                    icon={SecIcon}
                    title={sec?.label ?? sectionKey}
                    hint={sec?.description}
                  />
                  {baseFields.map((b) => (
                    <BaseFieldInput
                      key={b.key}
                      def={b}
                      publicName={publicName}
                      setPublicName={setPublicName}
                      description={description}
                      setDescription={setDescription}
                      instructions={instructions}
                      setInstructions={setInstructions}
                      medicalAlert={medicalAlert}
                      setMedicalAlert={setMedicalAlert}
                    />
                  ))}
                  {customFields.map((f) => (
                    <FieldInput key={f.key} def={f} value={values[f.key] ?? ''} onChange={(v) => setVal(f.key, v)} />
                  ))}
                </div>
              )
            })}

            {/* Emergency contacts repeater */}
            {purpose.id === 'EMERGENCY' ? (
              <div className="space-y-3">
                <SectionHeading icon={Phone} title="Emergency contacts" hint="Tap-to-call buttons on the scan page. Add up to 5." />
                {contacts.map((c, i) => (
                  <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    <Input
                      value={c.name}
                      onChange={(e) => setContacts((prev) => prev.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      placeholder="Contact name"
                      className="h-11"
                      aria-label={`Contact ${i + 1} name`}
                      maxLength={60}
                    />
                    <Input
                      value={c.phone}
                      onChange={(e) => setContacts((prev) => prev.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))}
                      placeholder="Phone number"
                      className="h-11"
                      aria-label={`Contact ${i + 1} phone`}
                      inputMode="tel"
                      maxLength={24}
                    />
                    <Input
                      value={c.relation}
                      onChange={(e) => setContacts((prev) => prev.map((x, j) => (j === i ? { ...x, relation: e.target.value } : x)))}
                      placeholder="Relation (e.g. Father)"
                      className="h-11"
                      aria-label={`Contact ${i + 1} relation`}
                      maxLength={40}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 shrink-0"
                      aria-label={`Remove contact ${i + 1}`}
                      onClick={() => setContacts((prev) => (prev.length === 1 ? prev : prev.filter((_, j) => j !== i)))}
                      disabled={contacts.length === 1}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                ))}
                {contacts.length < 5 ? (
                  <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setContacts((prev) => [...prev, { name: '', phone: '', relation: '' }])}>
                    <Plus className="size-4" aria-hidden /> Add another contact
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* STEP 2 - privacy + look */}
        {step === 2 && purpose ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink">Who may see what when they scan?</p>
              {VISIBILITY_PRESETS.map((p) => (
                <label
                  key={p.id}
                  className={
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ' +
                    (preset === p.id ? 'border-accent bg-accent/5 shadow-sm' : 'border-line bg-card hover:border-accent/50')
                  }
                >
                  <input
                    type="radio"
                    name="preset"
                    value={p.id}
                    checked={preset === p.id}
                    onChange={() => setPreset(p.id)}
                    className="mt-1 accent-[var(--accent)]"
                    aria-label={p.label}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">{p.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">{p.description}</span>
                  </span>
                </label>
              ))}
              <p className="text-xs text-ink-soft">
                This is only a starting point - after creating, open the QR and fine-tune every single field, exactly like card controls in a banking app.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Scan page theme">
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger className="h-11 w-full" aria-label="Theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {THEME_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Accent colour">
                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  {ACCENT_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Accent ${c}`}
                      aria-pressed={accent === c}
                      onClick={() => setAccent(c)}
                      className={
                        'h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ' +
                        (accent === c ? 'border-ink shadow-md' : 'border-transparent')
                      }
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </Field>
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
              <Switch checked={activate} onCheckedChange={(v) => setActivate(v)} aria-label="Activate immediately" />
              Activate immediately - scanners can see the profile right away
            </label>
          </div>
        ) : null}

        {/* STEP 3 - the generated QR */}
        {step === 3 ? (
          <div className="flex flex-col items-center gap-4 pb-2">
            {qrDataUrl ? (
              <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
                <img src={qrDataUrl} alt={`QR code for ${createdRef}`} className="h-56 w-56" />
              </div>
            ) : (
              <div className="flex h-56 w-56 items-center justify-center rounded-2xl border border-line bg-secondary/40">
                <RefreshCw className="size-6 animate-spin text-ink-soft" aria-hidden />
              </div>
            )}
            <div className="text-center">
              <p className="font-mono text-sm font-semibold text-ink">{createdRef}</p>
              <p className="mt-1 max-w-sm break-all text-xs text-ink-soft">
                Encodes a secure QRSafe link - scanners always land on your verified scan page, never raw text.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => void download('png')}>
                <Download className="size-4" aria-hidden /> Download PNG
              </Button>
              <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => void download('svg')}>
                <Download className="size-4" aria-hidden /> Download SVG
              </Button>
              <Button
                variant="outline"
                className="liquid-btn liquid-btn-ghost h-11"
                onClick={() => {
                  const w = window.open(scanUrl, '_blank')
                  if (!w) toast.error('Allow pop-ups to preview the scan page')
                }}
              >
                <Info className="size-4" aria-hidden /> Preview scan page
              </Button>
            </div>
            {!activate ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                This identity is created but not activated yet. Activate it from the dashboard when your sticker or tag is printed.
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Footer controls */}
        <DialogFooter className="gap-2">
          {step === 0 ? (
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          ) : step === 3 ? (
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => setStep((s) => (s === 1 ? 0 : 1))} disabled={busy}>
                <ArrowLeft className="size-4" aria-hidden /> Back
              </Button>
              {step === 1 ? (
                <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setStep(2)} disabled={!canProceedForm || busy}>
                  Continue <ArrowRight className="size-4" aria-hidden />
                </Button>
              ) : (
                <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => void submit()} disabled={busy}>
                  {busy ? 'Generating...' : activate ? 'Generate & activate QR' : 'Generate QR'}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SectionHeading({ icon: Icon, title, hint }: { icon: typeof Info; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-2 border-b border-line pb-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
        <Icon className="size-3.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {hint ? <p className="text-xs text-ink-soft">{hint}</p> : null}
      </div>
    </div>
  )
}

function BaseFieldInput({
  def,
  publicName,
  setPublicName,
  description,
  setDescription,
  instructions,
  setInstructions,
  medicalAlert,
  setMedicalAlert,
}: {
  def: { key: string; label: string; hint?: string }
  publicName: string
  setPublicName: (v: string) => void
  description: string
  setDescription: (v: string) => void
  instructions: string
  setInstructions: (v: string) => void
  medicalAlert: string
  setMedicalAlert: (v: string) => void
}) {
  switch (def.key) {
    case 'publicName':
      return (
        <Field label={def.label} hint={def.hint}>
          <Input value={publicName} onChange={(e) => setPublicName(e.target.value)} placeholder="Shown as the headline when scanned" className="h-11" maxLength={60} />
        </Field>
      )
    case 'description':
      return (
        <Field label={def.label} hint={def.hint}>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A sentence or two scanners will read" rows={2} maxLength={500} />
        </Field>
      )
    case 'instructions':
      return (
        <Field label={def.label} hint={def.hint}>
          <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="What exactly should the person who scans do?" rows={2} maxLength={300} />
        </Field>
      )
    case 'medicalAlert':
      return (
        <Field label={def.label} hint={def.hint ?? 'Displayed as a red banner - keep it short and critical only.'}>
          <Input value={medicalAlert} onChange={(e) => setMedicalAlert(e.target.value)} placeholder="e.g. Insulin dependent diabetic" className="h-11" maxLength={200} />
        </Field>
      )
    default:
      // photo base field: owner can attach it later from the identity tab
      return (
        <div className="rounded-lg border border-dashed border-line bg-secondary/40 px-3 py-2.5">
          <p className="text-xs text-ink-soft">{def.label}: you can attach a photo after creating, from the identity tab.</p>
        </div>
      )
  }
}

function FieldInput({ def, value, onChange }: { def: FieldDef; value: string; onChange: (v: string) => void }) {
  if (def.kind === 'textarea') {
    return (
      <Field label={def.label} hint={def.hint}>
        <Textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={def.placeholder} rows={2} maxLength={def.maxLength ?? 300} />
      </Field>
    )
  }
  if (def.kind === 'select') {
    return (
      <Field label={def.label} hint={def.hint}>
        <Select value={value || '_none'} onValueChange={(v) => onChange(v === '_none' ? '' : v)}>
          <SelectTrigger className="h-11 w-full" aria-label={def.label}>
            <SelectValue placeholder="Choose..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_none">Not specified</SelectItem>
            {(def.options ?? []).map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    )
  }
  return (
    <Field label={def.label} hint={def.hint}>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={def.placeholder}
        className="h-11"
        inputMode={def.kind === 'tel' ? 'tel' : def.kind === 'email' ? 'email' : def.kind === 'url' ? 'url' : def.kind === 'number' ? 'numeric' : undefined}
        type={def.kind === 'email' ? 'email' : def.kind === 'url' ? 'url' : 'text'}
        maxLength={def.maxLength ?? 120}
      />
    </Field>
  )
}

// Keep the dynamic icon maps typed without unused-import churn.
void SECTION_ICON
