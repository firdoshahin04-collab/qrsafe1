'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiPatch, apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
  PageHeader,
  Chip,
  Field,
  ITEM_STATE_LABEL,
  ITEM_STATE_TONE,
  ListSkeleton,
  ErrorPanel,
  daysUntil,
  fmtDate,
  showErr,
} from '../ui'
import type { DashboardNav } from '../types'
import { Reveal, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import { Float3D } from '@/components/shared/scroll-3d'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { CalendarClock, Package, Pencil, Plus, ScrollText, Wrench } from 'lucide-react'

interface ItemRow {
  id: string
  name: string
  category: string
  description: string | null
  state: string
  serialNumber: string | null
  internalRef: string | null
  color: string | null
  model: string | null
  purchaseDate: string | null
  warrantyExpiry: string | null
  warrantyProvider: string | null
  maintenanceDue: string | null
  maintenanceNote: string | null
  qr: { id: string; ref: string; name: string; status: string } | null
  transfers: Array<{ id: string; fromRef: string; toRef: string; method: string; confirmStatus: string; createdAt: string }>
}

interface ItemsPayload {
  items: ItemRow[]
}
interface QrsPayload {
  qrs: Array<{ id: string; name: string; ref: string; status: string }>
}

const STATES = ['IN_USE', 'STORED', 'LOST', 'RECOVERED', 'SOLD', 'GIFTED', 'DONATED', 'RETIRED']
const CATEGORIES = ['Luggage', 'Electronics', 'Keys', 'Wallet', 'Pet', 'Documents', 'Bicycle', 'Tools', 'Other']

export default function ItemsView({ initialAction }: { nav?: DashboardNav; initialAction?: 'add' }) {
  const { data, error, loading, refresh } = useApi<ItemsPayload>('/api/items')
  const qrs = useApi<QrsPayload>('/api/qrs?sort=name')
  const [addOpen, setAddOpen] = useState(initialAction === 'add')
  const [editTarget, setEditTarget] = useState<ItemRow | null>(null)
  const [transferTarget, setTransferTarget] = useState<ItemRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const items = data?.items ?? []

  const changeState = async (item: ItemRow, state: string) => {
    setBusyId(item.id)
    try {
      const res = await apiPatch<{ suggestion: string | null }>('/api/items', { id: item.id, state })
      toast.success(`"${item.name}" is now ${ITEM_STATE_LABEL[state] ?? state}`)
      if (res.suggestion) toast.warning(res.suggestion)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const dueSoon = items.filter((i) => {
    const days = daysUntil(i.maintenanceDue)
    return days !== null && days <= 30
  })

  return (
    <div>
      <PageHeader title="Items" description="Your registered belongings - lifecycle, warranty and maintenance in one place.">
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" aria-hidden /> Add item
        </Button>
      </PageHeader>

      {/* Maintenance reminders */}
      {dueSoon.length > 0 ? (
        <Reveal>
          <section
            aria-labelledby="maintenance-reminders"
            className="relative mb-6 overflow-hidden rounded-xl border border-orange-200 bg-orange-50 p-4"
          >
            <FloatingOrbs count={4} className="opacity-50" />
            <h2 id="maintenance-reminders" className="mb-2 flex items-center gap-2 text-sm font-semibold text-orange-800">
              <Wrench className="size-4" aria-hidden /> Maintenance due soon
              <Float3D y={6} className="ml-auto">
                <span
                  aria-hidden
                  className="glass-chip neon-teal flex h-8 w-8 items-center justify-center rounded-lg text-brand"
                >
                  <CalendarClock className="size-4" aria-hidden />
                </span>
              </Float3D>
            </h2>
            <ul className="space-y-1.5">
              {dueSoon.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-2 text-sm text-orange-800">
                  <span className="font-medium">{i.name}</span>
                  <span>due {fmtDate(i.maintenanceDue)}</span>
                  {i.maintenanceNote ? <span className="text-xs text-orange-700">({i.maintenanceNote})</span> : null}
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      ) : null}

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <Reveal y={14}>
          <ListSkeleton rows={3} />
        </Reveal>
      ) : items.length === 0 ? (
        <Reveal y={14}>
          <EmptyState
            icon={<Package className="size-5" aria-hidden />}
            title="No items registered"
            description="Register an item to track its warranty, maintenance and lost-state - even without a QR."
            action={
              <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setAddOpen(true)}>
                <Plus className="size-4" aria-hidden /> Add your first item
              </Button>
            }
          />
        </Reveal>
      ) : (
        <Stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const warrantyDays = daysUntil(item.warrantyExpiry)
            return (
              <StaggerItem key={item.id} className="h-full">
                <Tilt3D max={5} className="h-full rounded-xl">
                  <Card className="card-lift h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-ink">{item.name}</h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Chip tone={ITEM_STATE_TONE[item.state] ?? 'neutral'}>
                            {ITEM_STATE_LABEL[item.state] ?? item.state}
                          </Chip>
                          <Chip>{item.category}</Chip>
                          {warrantyDays !== null && warrantyDays >= 0 && warrantyDays < 90 ? (
                            <Chip tone="warn">Warranty expires in {warrantyDays}d</Chip>
                          ) : null}
                          {warrantyDays !== null && warrantyDays < 0 ? <Chip tone="danger">Warranty expired</Chip> : null}
                        </div>
                      </div>
                      <Select value={item.state} onValueChange={(v) => changeState(item, v)}>
                        <SelectTrigger
                          aria-label={`Change state of ${item.name}`}
                          className="h-11 w-[130px] shrink-0 text-xs"
                          disabled={busyId === item.id}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {ITEM_STATE_LABEL[s] ?? s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <dl className="mt-3 space-y-1 text-xs text-ink-soft">
                      {item.serialNumber ? (
                        <div className="flex justify-between gap-2"><dt>Serial</dt><dd className="font-mono">{item.serialNumber}</dd></div>
                      ) : null}
                      {item.model ? <div className="flex justify-between gap-2"><dt>Model</dt><dd>{item.model}</dd></div> : null}
                      {item.color ? <div className="flex justify-between gap-2"><dt>Color</dt><dd>{item.color}</dd></div> : null}
                      {item.purchaseDate ? (
                        <div className="flex justify-between gap-2"><dt>Purchased</dt><dd>{fmtDate(item.purchaseDate)}</dd></div>
                      ) : null}
                      {item.maintenanceDue ? (
                        <div className="flex justify-between gap-2">
                          <dt>Maintenance due</dt>
                          <dd className="flex items-center gap-1">
                            <CalendarClock className="size-3" aria-hidden /> {fmtDate(item.maintenanceDue)}
                          </dd>
                        </div>
                      ) : null}
                    </dl>

                    {item.qr ? (
                      <div className="mt-3 flex items-center gap-2 rounded-lg bg-accent px-3 py-2">
                        <Package className="size-4 shrink-0 text-accent-foreground" aria-hidden />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-accent-foreground">QR: {item.qr.name}</p>
                          <p className="font-mono text-[11px] text-accent-foreground/70">{item.qr.ref}</p>
                        </div>
                        <StatusBadge status={item.qr.status} className="ml-auto shrink-0 scale-90" />
                      </div>
                    ) : (
                      <p className="mt-3 rounded-lg border border-dashed border-line px-3 py-2 text-xs text-ink-soft">
                        No QR linked yet - create one from the QR identities page.
                      </p>
                    )}

                    {item.transfers.length > 0 ? (
                      <Button
                        variant="ghost"
                        className="mt-2 h-11 w-full justify-start gap-2 text-xs text-ink-soft"
                        onClick={() => setTransferTarget(item)}
                      >
                        <ScrollText className="size-3.5" aria-hidden />
                        {item.transfers.length} transfer record{item.transfers.length > 1 ? 's' : ''}
                      </Button>
                    ) : null}

                    <div className="mt-2 flex justify-end border-t border-line pt-2">
                      <Button variant="ghost" className="h-11 gap-2 text-sm" onClick={() => setEditTarget(item)}>
                        <Pencil className="size-4" aria-hidden /> Edit
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                </Tilt3D>
              </StaggerItem>
            )
          })}
        </Stagger>
      )}

      <ItemFormDialog
        open={addOpen || !!editTarget}
        item={editTarget}
        qrOptions={qrs.data?.qrs ?? []}
        onOpenChange={(v) => {
          if (!v) {
            setAddOpen(false)
            setEditTarget(null)
          }
        }}
        onSaved={() => {
          refresh()
          qrs.refresh()
        }}
      />

      {/* Transfer records dialog */}
      <Dialog open={!!transferTarget} onOpenChange={(v) => !v && setTransferTarget(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Transfer records</DialogTitle>
            <DialogDescription>
              Ownership trail for {transferTarget?.name}. Keep the chain clean when items change hands.
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {transferTarget?.transfers.map((t) => (
              <li key={t.id} className="rounded-lg border border-line p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {t.method}
                  </Badge>
                  <span className="text-xs text-ink-soft">{fmtDate(t.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-ink-soft">
                  <span className="font-mono text-xs">{t.fromRef}</span> → <span className="font-mono text-xs">{t.toRef}</span>
                </p>
                <p className="mt-1 text-xs">
                  Confirmation: <span className={t.confirmStatus === 'CONFIRMED' ? 'font-medium text-emerald-700' : 'text-ink-soft'}>{t.confirmStatus.toLowerCase()}</span>
                </p>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Add / edit dialog                                                   */
/* ------------------------------------------------------------------ */

function ItemFormDialog({
  open,
  item,
  qrOptions,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  item: ItemRow | null
  qrOptions: Array<{ id: string; name: string; ref: string }>
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const editing = !!item
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Electronics')
  const [qrId, setQrId] = useState('none')
  const [serialNumber, setSerialNumber] = useState('')
  const [internalRef, setInternalRef] = useState('')
  const [color, setColor] = useState('')
  const [model, setModel] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [warrantyExpiry, setWarrantyExpiry] = useState('')
  const [warrantyProvider, setWarrantyProvider] = useState('')
  const [maintenanceDue, setMaintenanceDue] = useState('')
  const [maintenanceNote, setMaintenanceNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(item?.name ?? '')
    setCategory(item?.category ?? 'Electronics')
    setQrId(item?.qr?.id ?? 'none')
    setSerialNumber(item?.serialNumber ?? '')
    setInternalRef(item?.internalRef ?? '')
    setColor(item?.color ?? '')
    setModel(item?.model ?? '')
    setPurchaseDate(item?.purchaseDate ? item.purchaseDate.slice(0, 10) : '')
    setWarrantyExpiry(item?.warrantyExpiry ? item.warrantyExpiry.slice(0, 10) : '')
    setWarrantyProvider(item?.warrantyProvider ?? '')
    setMaintenanceDue(item?.maintenanceDue ? item.maintenanceDue.slice(0, 10) : '')
    setMaintenanceNote(item?.maintenanceNote ?? '')
  }, [open, item])

  const submit = async () => {
    if (name.trim().length < 2) {
      toast.error('Item name needs at least 2 characters')
      return
    }
    setBusy(true)
    const payload = {
      name: name.trim(),
      category,
      qrId: qrId === 'none' ? '' : qrId,
      serialNumber: serialNumber.trim(),
      internalRef: internalRef.trim(),
      color: color.trim(),
      model: model.trim(),
      purchaseDate,
      warrantyExpiry,
      warrantyProvider: warrantyProvider.trim(),
      maintenanceDue,
      maintenanceNote: maintenanceNote.trim(),
    }
    try {
      if (editing && item) {
        await apiPatch('/api/items', { id: item.id, ...payload })
        toast.success(`"${payload.name}" updated`)
      } else {
        const res = await apiPost<{ duplicateWarning: string | null }>('/api/items', payload)
        toast.success(`"${payload.name}" registered`)
        if (res.duplicateWarning) toast.warning(res.duplicateWarning)
      }
      onOpenChange(false)
      onSaved()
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
          <DialogTitle className="font-display">{editing ? 'Edit item' : 'Add item'}</DialogTitle>
          <DialogDescription>
            {editing ? 'Update details, warranty or maintenance schedule.' : 'Register what you own. Link a QR if you have one.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={80} />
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
          </div>
          <Field label="Link QR identity" hint="Optional - lets finders report this item instantly.">
            <Select value={qrId} onValueChange={setQrId}>
              <SelectTrigger className="h-11 w-full" aria-label="Linked QR">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No QR</SelectItem>
                {qrOptions.map((q) => (
                  <SelectItem key={q.id} value={q.id}>
                    {q.name} ({q.ref})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Serial number">
              <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} className="h-11" maxLength={80} />
            </Field>
            <Field label="Internal reference">
              <Input value={internalRef} onChange={(e) => setInternalRef(e.target.value)} className="h-11" maxLength={80} />
            </Field>
            <Field label="Color">
              <Input value={color} onChange={(e) => setColor(e.target.value)} className="h-11" maxLength={40} />
            </Field>
            <Field label="Model">
              <Input value={model} onChange={(e) => setModel(e.target.value)} className="h-11" maxLength={80} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Purchase date">
              <Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="h-11" aria-label="Purchase date" />
            </Field>
            <Field label="Warranty expiry">
              <Input type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} className="h-11" aria-label="Warranty expiry" />
            </Field>
            <Field label="Warranty provider">
              <Input value={warrantyProvider} onChange={(e) => setWarrantyProvider(e.target.value)} className="h-11" maxLength={80} />
            </Field>
            <Field label="Maintenance due">
              <Input type="date" value={maintenanceDue} onChange={(e) => setMaintenanceDue(e.target.value)} className="h-11" aria-label="Maintenance due date" />
            </Field>
          </div>
          <Field label="Maintenance note" hint="e.g. Serviced annually in March.">
            <Textarea value={maintenanceNote} onChange={(e) => setMaintenanceNote(e.target.value)} rows={2} maxLength={300} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="liquid-btn liquid-btn-primary h-11" onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : editing ? 'Save changes' : 'Add item'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
