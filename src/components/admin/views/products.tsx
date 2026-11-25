'use client'

import { useMemo, useState } from 'react'
import { Loader2, PackageOpen, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiDelete, apiPatch, apiPost, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, ConfirmDialog, fmtINR, LoadError, TableSkeleton } from '../kit'

interface Product {
  id: string
  name: string
  slug: string
  description: string
  category: string
  price: number
  compareAt: number | null
  icon: string
  features: string[]
  active: boolean
  stock: number
  includesQrs: number
}

const CATEGORIES = ['PERSONAL', 'LOST_ITEM', 'FAMILY', 'EMERGENCY_CARD', 'SENIOR', 'CHILD', 'CUSTOM']

interface FormState {
  name: string
  description: string
  category: string
  priceRupees: string
  compareAtRupees: string
  icon: string
  features: string[]
  active: boolean
  stock: string
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  category: 'PERSONAL',
  priceRupees: '',
  compareAtRupees: '',
  icon: 'qr-code',
  features: [],
  active: true,
  stock: '999',
}

export default function ProductsView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('products.manage')
  const { data, error, loading, refresh } = useApi<{ products: Product[] }>('/api/admin/products')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [featureDraft, setFeatureDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [disableTarget, setDisableTarget] = useState<Product | null>(null)

  const products = data?.products ?? []
  const activeCount = useMemo(() => products.filter((p) => p.active).length, [products])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFeatureDraft('')
    setDialogOpen(true)
  }

  function openEdit(p: Product) {
    setEditing(p)
    setForm({
      name: p.name,
      description: p.description,
      category: p.category,
      priceRupees: String(p.price / 100),
      compareAtRupees: p.compareAt != null ? String(p.compareAt / 100) : '',
      icon: p.icon,
      features: [...p.features],
      active: p.active,
      stock: String(p.stock),
    })
    setFeatureDraft('')
    setDialogOpen(true)
  }

  function addFeature() {
    const value = featureDraft.trim()
    if (!value || form.features.length >= 8) return
    setForm((f) => ({ ...f, features: [...f.features, value] }))
    setFeatureDraft('')
  }

  function validate(): string | null {
    if (form.name.trim().length < 2) return 'Name needs at least 2 characters.'
    if (form.description.trim().length < 4) return 'Description needs at least 4 characters.'
    const price = Number(form.priceRupees)
    if (!Number.isFinite(price) || price < 0) return 'Enter a valid price in rupees.'
    return null
  }

  async function save() {
    const problem = validate()
    if (problem) {
      toast.error(problem)
      return
    }
    setSaving(true)
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Math.round(Number(form.priceRupees) * 100),
      compareAt:
        form.compareAtRupees.trim() === '' ? null : Math.round(Number(form.compareAtRupees) * 100),
      icon: form.icon.trim() || 'qr-code',
      features: form.features,
      active: form.active,
      stock: Math.max(0, Math.round(Number(form.stock) || 0)),
    }
    try {
      if (editing) {
        await apiPatch('/api/admin/products', { id: editing.id, ...payload })
        toast.success('Product updated')
      } else {
        await apiPost('/api/admin/products', payload)
        toast.success('Product created')
      }
      setDialogOpen(false)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function disableProduct(p: Product) {
    try {
      await apiDelete(`/api/admin/products?id=${encodeURIComponent(p.id)}`)
      toast.success(`${p.name} disabled - it is no longer sold`)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Products"
        description={`${products.length} listed - ${activeCount} active. Prices in INR.`}
        actions={
          canManage ? (
            <Button className="h-9" onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New product
            </Button>
          ) : null
        }
      />

      {loading && !data ? (
        <TableSkeleton rows={5} cols={6} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<PackageOpen className="h-5 w-5" aria-hidden />}
          title="No products yet"
          description="Create the QR kits and cards you want to sell in the store."
          action={
            canManage ? (
              <Button size="sm" onClick={openCreate}>
                <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Create first product
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Compare at</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id} className="h-11">
                  <TableCell className="pl-4">
                    <p className="text-[13px] font-medium text-ink">{p.name}</p>
                    <p className="max-w-64 truncate text-xs text-ink-soft">{p.description}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-secondary text-[11px] text-ink-soft">
                      {p.category.replaceAll('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[13px] font-medium tabular-nums text-ink">{fmtINR(p.price)}</TableCell>
                  <TableCell className="text-[13px] tabular-nums text-ink-soft line-through">
                    {p.compareAt != null ? fmtINR(p.compareAt) : '-'}
                  </TableCell>
                  <TableCell className="tabular-nums text-ink-soft">{p.stock}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs font-medium',
                        p.active ? 'text-emerald-700' : 'text-ink-soft'
                      )}
                    >
                      <span className={cn('h-1.5 w-1.5 rounded-full', p.active ? 'bg-good' : 'bg-ink-soft/50')} aria-hidden />
                      {p.active ? 'Active' : 'Disabled'}
                    </span>
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    {canManage ? (
                      <span className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="sm" className="h-8" onClick={() => openEdit(p)}>
                          <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Edit
                        </Button>
                        {p.active ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setDisableTarget(p)}
                          >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Disable
                          </Button>
                        ) : null}
                      </span>
                    ) : (
                      <span className="text-xs text-ink-soft">Read only</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!saving) setDialogOpen(open) }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg thin-scroll">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : 'New product'}</DialogTitle>
            <DialogDescription>
              Pricing is stored in paise; enter amounts in rupees.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Name</Label>
              <Input id="p-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-desc">Description</Label>
              <Input
                id="p-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What is included and who it is for"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                  <SelectTrigger aria-label="Category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c.replaceAll('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-icon">Icon key</Label>
                <Input
                  id="p-icon"
                  value={form.icon}
                  onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                  placeholder="qr-code"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Price (INR)</Label>
                <Input
                  id="p-price"
                  inputMode="decimal"
                  value={form.priceRupees}
                  onChange={(e) => setForm((f) => ({ ...f, priceRupees: e.target.value }))}
                  placeholder="499"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-compare">Compare at</Label>
                <Input
                  id="p-compare"
                  inputMode="decimal"
                  value={form.compareAtRupees}
                  onChange={(e) => setForm((f) => ({ ...f, compareAtRupees: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-stock">Stock</Label>
                <Input
                  id="p-stock"
                  inputMode="numeric"
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Features (max 8)</Label>
              {form.features.length > 0 ? (
                <ul className="space-y-1.5">
                  {form.features.map((f, idx) => (
                    <li key={`${f}-${idx}`} className="flex items-center gap-2 rounded-lg border border-line bg-muted/30 px-3 py-1.5">
                      <span className="flex-1 truncate text-[13px] text-ink">{f}</span>
                      <button
                        aria-label={`Remove feature ${f}`}
                        onClick={() => setForm((s) => ({ ...s, features: s.features.filter((_, i) => i !== idx) }))}
                        className="rounded p-1 text-ink-soft hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="flex gap-2">
                <Input
                  value={featureDraft}
                  onChange={(e) => setFeatureDraft(e.target.value)}
                  placeholder="e.g. 2 scannable QR stickers"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addFeature()
                    }
                  }}
                />
                <Button type="button" variant="outline" className="h-10 shrink-0" onClick={addFeature} disabled={form.features.length >= 8}>
                  Add
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
              <div>
                <Label htmlFor="p-active">Available for sale</Label>
                <p className="text-xs text-ink-soft">Disabled products are hidden from the store.</p>
              </div>
              <Switch
                id="p-active"
                checked={form.active}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, active: checked }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              {editing ? 'Save changes' : 'Create product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!disableTarget}
        onOpenChange={(open) => {
          if (!open) setDisableTarget(null)
        }}
        title={`Disable ${disableTarget?.name ?? ''}?`}
        description="The product stops appearing in the store. Order history is preserved - products are never hard-deleted."
        confirmLabel="Disable product"
        destructive
        onConfirm={() => {
          if (disableTarget) disableProduct(disableTarget)
        }}
      />
    </div>
  )
}
