'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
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
import type { DashboardNav } from '../types'
import {
  Download,
  FolderInput,
  MoreVertical,
  PackageSearch,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Undo2,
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

const CATEGORIES = ['Luggage', 'Electronics', 'Keys', 'Wallet', 'Pet', 'Documents', 'Bicycle', 'Other']
const PRESETS = [
  { value: 'max_privacy', label: 'Maximum Privacy', hint: 'Only category + secure contact' },
  { value: 'standard', label: 'Standard Lost & Found', hint: 'Display name, category, instructions' },
  { value: 'family', label: 'Family Controlled', hint: 'Name + instructions only' },
  { value: 'emergency', label: 'Emergency Essentials', hint: 'Adds approved medical alert' },
]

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

  const url = useMemo(() => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (status !== 'all') params.set('status', status)
    if (purpose !== 'all') params.set('purpose', purpose)
    params.set('sort', sort)
    return `/api/qrs?${params.toString()}`
  }, [q, status, purpose, sort])

  const { data, error, loading, refresh } = useApi<QrsPayload>(url)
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
        <Button className="h-11" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden /> Create QR
        </Button>
      </PageHeader>

      {/* Filters */}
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
          <SelectTrigger aria-label="Filter by purpose" className="h-11 w-[150px]">
            <SelectValue placeholder="Purpose" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All purposes</SelectItem>
            <SelectItem value="LOST_ITEM">Lost item</SelectItem>
            <SelectItem value="EMERGENCY">Emergency</SelectItem>
            <SelectItem value="PERSONAL">Personal</SelectItem>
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

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={4} />
      ) : qrs.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="size-5" aria-hidden />}
          title={q || status !== 'all' || purpose !== 'all' ? 'No identities match these filters' : 'No QR identities yet'}
          description={
            q || status !== 'all' || purpose !== 'all'
              ? 'Try clearing the search or filters above.'
              : 'Create your first QR identity - it takes under a minute and works forever.'
          }
          action={
            q || status !== 'all' || purpose !== 'all' ? (
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  setQ('')
                  setStatus('all')
                  setPurpose('all')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button className="h-11" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" aria-hidden /> Create your first QR
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Select-all row */}
          <div className="mb-3 flex items-center gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-soft">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(v) => setSelected(v === true ? new Set(qrs.map((r) => r.id)) : new Set())}
                aria-label="Select all identities"
              />
              Select all ({qrs.length})
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {qrs.map((qr) => {
              const meta = PURPOSE_META[qr.purpose]
              const Icon = meta?.Icon ?? PackageSearch
              return (
                <Card key={qr.id} className="card-lift overflow-hidden">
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
                          <DropdownMenuItem
                            onClick={() => (window.location.href = `/api/qrs/${qr.id}/download?format=png`)}
                          >
                            <Download className="size-4" aria-hidden /> Download PNG
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => (window.location.href = `/api/qrs/${qr.id}/download?format=svg`)}
                          >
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
              )
            })}
          </div>
        </>
      )}

      {/* Bulk action bar */}
      {selected.size > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 py-3 backdrop-blur lg:pl-[17.5rem]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink">{selected.size} selected</span>
            <Button variant="outline" className="h-11" disabled={bulkBusy} onClick={() => runBulk('pause')}>
              <PauseCircle className="size-4" aria-hidden /> Pause
            </Button>
            <Button variant="outline" className="h-11" disabled={bulkBusy} onClick={() => runBulk('activate')}>
              <PlayCircle className="size-4" aria-hidden /> Activate
            </Button>
            <Button
              variant="outline"
              className="h-11"
              disabled={bulkBusy}
              onClick={() => setBulkMoveOpen(true)}
            >
              <FolderInput className="size-4" aria-hidden /> Move to collection
            </Button>
            <Button variant="ghost" className="h-11" onClick={() => setSelected(new Set())}>
              Clear selection
            </Button>
          </div>
        </div>
      ) : null}

      <CreateQrDialog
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
            <AlertDialogTitle>Revoke "{revokeTarget?.name}"?</AlertDialogTitle>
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
                  className="h-11 w-full justify-between"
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
/* Create dialog                                                       */
/* ------------------------------------------------------------------ */

function CreateQrDialog({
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
  const [purpose, setPurpose] = useState('LOST_ITEM')
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Luggage')
  const [publicName, setPublicName] = useState('')
  const [publicInstructions, setPublicInstructions] = useState('')
  const [collectionId, setCollectionId] = useState('none')
  const [preset, setPreset] = useState('standard')
  const [activate, setActivate] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setPurpose('LOST_ITEM')
      setName('')
      setCategory('Luggage')
      setPublicName('')
      setPublicInstructions('')
      setCollectionId('none')
      setPreset('standard')
      setActivate(true)
    }
  }, [open])

  const submit = async () => {
    if (name.trim().length < 2) {
      toast.error('Give the identity a name (at least 2 characters)')
      return
    }
    setBusy(true)
    try {
      const res = await apiPost<{ qr: QrRow }>('/api/qrs', {
        purpose,
        name: name.trim(),
        category,
        publicName: publicName.trim(),
        publicInstructions: publicInstructions.trim(),
        collectionId: collectionId === 'none' ? '' : collectionId,
        preset,
        activate,
      })
      toast.success(`QR identity created (${res.qr.ref})`)
      onOpenChange(false)
      onCreated()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-lg thin-scroll">
        <DialogHeader>
          <DialogTitle className="font-display">Create QR identity</DialogTitle>
          <DialogDescription>
            A unique, unforgeable code. You control exactly what the public sees.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Purpose">
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger className="h-11 w-full" aria-label="Purpose">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LOST_ITEM">Lost item tag</SelectItem>
                <SelectItem value="EMERGENCY">Emergency profile</SelectItem>
                <SelectItem value="PERSONAL">Personal identity</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Name" hint="Private - only you see this.">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Blue backpack"
              className="h-11"
              maxLength={80}
            />
          </Field>
          <Field label="Category">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-11 w-full" aria-label="Category">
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
          </Field>
          <Field label="Public display name" hint="Optional. Shown to whoever scans the code.">
            <Input
              value={publicName}
              onChange={(e) => setPublicName(e.target.value)}
              placeholder="e.g. Blue backpack"
              className="h-11"
              maxLength={60}
            />
          </Field>
          <Field label="Public instructions" hint="What should the finder do?">
            <Textarea
              value={publicInstructions}
              onChange={(e) => setPublicInstructions(e.target.value)}
              placeholder="e.g. Please tap 'I found this' - the owner will contact you."
              rows={3}
              maxLength={300}
            />
          </Field>
          <Field label="Collection">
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
          <Field label="Privacy preset" hint="You can fine-tune every field later.">
            <Select value={preset} onValueChange={setPreset}>
              <SelectTrigger className="h-11 w-full" aria-label="Privacy preset">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESETS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    <span className="font-medium">{p.label}</span>
                    <span className="block text-xs text-ink-soft">{p.hint}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
            <Checkbox checked={activate} onCheckedChange={(v) => setActivate(v === true)} />
            Activate immediately
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="h-11" onClick={submit} disabled={busy}>
            {busy ? 'Creating...' : 'Create identity'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
