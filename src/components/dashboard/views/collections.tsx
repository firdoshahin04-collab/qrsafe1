'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { apiDelete, apiPatch, apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PageHeader, ErrorPanel, Field, ListSkeleton, showErr } from '../ui'
import { Stagger, StaggerItem } from '@/components/shared/reveal'
import type { DashboardNav } from '../types'
import {
  ArrowDown,
  ArrowUp,
  Backpack,
  Car,
  FolderOpen,
  KeyRound,
  type LucideIcon,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react'

interface CollectionRow {
  id: string
  name: string
  icon: string | null
  sort: number
  qrCount: number
}

const ICONS: Record<string, LucideIcon> = {
  folder: FolderOpen,
  backpack: Backpack,
  key: KeyRound,
  car: Car,
  star: Star,
}

const ICON_NAMES = Object.keys(ICONS)

export default function CollectionsView({ nav }: { nav: DashboardNav }) {
  const { data, error, loading, refresh } = useApi<{ collections: CollectionRow[] }>('/api/collections')
  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<CollectionRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CollectionRow | null>(null)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('folder')
  const [busy, setBusy] = useState(false)

  const openCreate = () => {
    setName('')
    setIcon('folder')
    setCreateOpen(true)
  }

  const openEdit = (c: CollectionRow) => {
    setName(c.name)
    setIcon(c.icon && ICONS[c.icon] ? c.icon : 'folder')
    setEditTarget(c)
  }

  const submit = async () => {
    if (!name.trim()) {
      toast.error('Collection needs a name')
      return
    }
    setBusy(true)
    try {
      if (editTarget) {
        await apiPatch('/api/collections', { id: editTarget.id, name: name.trim(), icon })
        toast.success('Collection updated')
      } else {
        await apiPost('/api/collections', { name: name.trim(), icon })
        toast.success(`Collection "${name.trim()}" created`)
      }
      setCreateOpen(false)
      setEditTarget(null)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await apiDelete(`/api/collections?id=${deleteTarget.id}`)
      toast.success(`Collection "${deleteTarget.name}" deleted. Its QRs are untouched.`)
      setDeleteTarget(null)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const reorder = async (c: CollectionRow, dir: 'up' | 'down') => {
    const cols = [...(data?.collections ?? [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    const idx = cols.findIndex((x) => x.id === c.id)
    const swapWith = dir === 'up' ? idx - 1 : idx + 1
    if (swapWith < 0 || swapWith >= cols.length) return
    try {
      // SWAP the two stored sort values. The previous code wrote the ARRAY
      // INDEX back (sort: idx), which for dense 0,1,2... lists wrote the
      // exact value each row already had - the arrows were a silent no-op.
      await apiPatch('/api/collections', { id: cols[idx].id, sort: cols[swapWith].sort ?? swapWith })
      await apiPatch('/api/collections', { id: cols[swapWith].id, sort: cols[idx].sort ?? idx })
      refresh()
    } catch (e) {
      showErr(e)
    }
  }

  const collections = [...(data?.collections ?? [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))

  return (
    <div>
      <PageHeader title="Collections" description="Group related QR identities - travel gear, keys, the family set.">
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={openCreate}>
          <Plus className="size-4" aria-hidden /> New collection
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={3} />
      ) : collections.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="size-5" aria-hidden />}
          title="No collections yet"
          description="Collections keep your identities organised. QRs work the same whether grouped or not."
          action={
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={openCreate}>
              <Plus className="size-4" aria-hidden /> Create a collection
            </Button>
          }
        />
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((c, idx) => {
            const Icon = (c.icon && ICONS[c.icon]) || FolderOpen
            return (
              <StaggerItem key={c.id} className="h-full">
                <Card className="card-lift">
                  <CardContent className="flex items-center gap-3 p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{c.name}</p>
                      <p className="text-xs text-ink-soft">
                        {c.qrCount} identit{c.qrCount === 1 ? 'y' : 'ies'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11"
                        aria-label={`Move ${c.name} up`}
                        disabled={idx === 0}
                        onClick={() => reorder(c, 'up')}
                      >
                        <ArrowUp className="size-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11"
                        aria-label={`Move ${c.name} down`}
                        disabled={idx === collections.length - 1}
                        onClick={() => reorder(c, 'down')}
                      >
                        <ArrowDown className="size-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11"
                        aria-label={`Edit ${c.name}`}
                        onClick={() => openEdit(c)}
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 text-red-600"
                        aria-label={`Delete ${c.name}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>
      )}

      {/* Create / edit dialog */}
      <Dialog open={createOpen || !!editTarget} onOpenChange={(v) => { if (!v) { setCreateOpen(false); setEditTarget(null) } }}>
        <DialogContent className="rounded-2xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">{editTarget ? 'Edit collection' : 'New collection'}</DialogTitle>
            <DialogDescription>Pick a name and a small icon. Collections are private to you.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={40} placeholder="e.g. Travel gear" />
            </Field>
            <Field label="Icon">
              <div className="flex gap-2" role="radiogroup" aria-label="Collection icon">
                {ICON_NAMES.map((n) => {
                  const I = ICONS[n]
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={icon === n}
                      aria-label={`Icon ${n}`}
                      onClick={() => setIcon(n)}
                      className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors ${
                        icon === n ? 'border-brand bg-accent text-accent-foreground' : 'border-line text-ink-soft hover:bg-muted'
                      }`}
                    >
                      <I className="size-5" aria-hidden />
                    </button>
                  )
                })}
              </div>
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => { setCreateOpen(false); setEditTarget(null) }} disabled={busy}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={submit} disabled={busy}>
              {busy ? 'Saving...' : editTarget ? 'Save changes' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              The collection is removed, but every QR identity inside it stays safe and keeps working.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={(e) => {
                e.preventDefault()
                remove()
              }}
            >
              Delete collection
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
