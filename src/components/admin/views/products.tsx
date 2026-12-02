'use client'

import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Boxes, ChevronDown, ImagePlus, Loader2, PackageOpen, Pencil, Plus, Settings2, Star, Trash2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { EASE_OUT, Reveal, Reveal3D, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import { Counter, Float3D } from '@/components/shared/scroll-3d'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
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

export interface DetailField {
  label: string
  key: string
  type: 'text' | 'tel' | 'number' | 'select' | 'textarea' | 'date'
  required?: boolean
  placeholder?: string
  help?: string
  options?: string[]
}

const FIELD_TYPES: DetailField['type'][] = ['text', 'tel', 'number', 'select', 'textarea', 'date']
const MAX_SCHEMA_FIELDS = 12

function slugKey(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

interface Product {
  id: string
  name: string
  slug: string
  description: string
  category: string
  price: number
  compareAt: number | null
  icon: string
  image?: string | null
  images?: string[]
  detailsSchema?: DetailField[] | null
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
  image: string
  images: string[]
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
  image: '',
  images: [],
  features: [],
  active: true,
  stock: '999',
}

const MAX_PHOTOS = 8

/** Reads a File and returns a resized JPEG data URL (max 900px, q0.82). */
async function fileToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const max = 900
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}

/** Resolves when `src` loads as an image; rejects if it fails or stalls over 8s. */
function probeImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const timer = setTimeout(() => {
      img.onload = null
      img.onerror = null
      img.src = ''
      reject(new Error('timed out'))
    }, 8000)
    img.onload = () => {
      clearTimeout(timer)
      resolve()
    }
    img.onerror = () => {
      clearTimeout(timer)
      reject(new Error('not an image'))
    }
    img.src = src
  })
}

export default function ProductsView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('products.manage')
  const reduce = useReducedMotion()
  const { data, error, loading, refresh } = useApi<{ products: Product[] }>('/api/admin/products')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [featureDraft, setFeatureDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [disableTarget, setDisableTarget] = useState<Product | null>(null)

  // Customisation form builder (kept out of FormState so select option
  // drafts survive comma keystrokes without cursor jumps).
  const [schemaRows, setSchemaRows] = useState<DetailField[]>([])
  const [optionDrafts, setOptionDrafts] = useState<string[]>([])
  const [schemaOpen, setSchemaOpen] = useState(false)

  // Photo manager: URL draft + upload progress.
  const [photoUrlDraft, setPhotoUrlDraft] = useState('')
  const [uploadingPhotos, setUploadingPhotos] = useState(false)
  const [photoProgress, setPhotoProgress] = useState<{ done: number; total: number } | null>(null)
  const [probingUrl, setProbingUrl] = useState(false)

  async function addPhotoUrl() {
    const url = photoUrlDraft.trim()
    if (!url || form.images.length >= MAX_PHOTOS || probingUrl) return
    if (!/^(https?:\/\/|\/|data:image\/)/i.test(url)) {
      toast.error('That does not look like an image link - use https://…, /products/photo.png or a data:image URL')
      return
    }
    setProbingUrl(true)
    try {
      // Verify the link really renders as an image before it joins the gallery.
      await probeImage(url)
      setForm((f) => (f.images.length >= MAX_PHOTOS ? f : { ...f, images: [...f.images, url] }))
      setPhotoUrlDraft('')
    } catch {
      toast.error('That URL did not load as an image - check the link (or CORS) and try again')
    } finally {
      setProbingUrl(false)
    }
  }

  function removePhoto(idx: number) {
    setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))
  }

  function makeCover(idx: number) {
    setForm((f) => {
      const next = [...f.images]
      const [picked] = next.splice(idx, 1)
      return { ...f, images: [picked, ...next] }
    })
  }

  async function handlePhotoFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const room = MAX_PHOTOS - form.images.length
    if (room <= 0) {
      toast.error(`Maximum ${MAX_PHOTOS} photos per product`)
      return
    }
    const list = Array.from(files)
    // Friendly validation: anything that is not an image is named and skipped.
    const rejected = list.filter((f) => !f.type.startsWith('image/'))
    if (rejected.length > 0) {
      toast.error(
        `${rejected.length} file${rejected.length === 1 ? ' was' : 's were'} skipped - images only (JPG, PNG, WebP, GIF): ${rejected
          .map((f) => f.name)
          .slice(0, 3)
          .join(', ')}${rejected.length > 3 ? '…' : ''}`,
      )
    }
    const candidates = list.filter((f) => f.type.startsWith('image/'))
    const usable = candidates.slice(0, room)
    if (candidates.length > room) {
      toast.info(`The gallery holds ${MAX_PHOTOS} photos - added the first ${room}`)
    }
    if (usable.length === 0) return
    setUploadingPhotos(true)
    setPhotoProgress({ done: 0, total: usable.length })
    try {
      // Add each photo the moment it is optimised so previews appear instantly.
      let done = 0
      let added = 0
      for (const file of usable) {
        try {
          const dataUrl = await fileToDataUrl(file)
          setForm((f) => (f.images.length >= MAX_PHOTOS ? f : { ...f, images: [...f.images, dataUrl] }))
          added += 1
        } catch {
          toast.error(`${file.name} could not be read as an image`)
        }
        done += 1
        setPhotoProgress({ done, total: usable.length })
      }
      if (added > 0) toast.success(`${added} photo${added === 1 ? '' : 's'} added`)
    } finally {
      setUploadingPhotos(false)
      setPhotoProgress(null)
    }
  }

  const products = data?.products ?? []
  const activeCount = useMemo(() => products.filter((p) => p.active).length, [products])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFeatureDraft('')
    setSchemaRows([])
    setOptionDrafts([])
    setSchemaOpen(false)
    setDialogOpen(true)
  }

  function openEdit(p: Product) {
    const schema = (p.detailsSchema ?? []).slice(0, MAX_SCHEMA_FIELDS)
    setEditing(p)
    setForm({
      name: p.name,
      description: p.description,
      category: p.category,
      priceRupees: String(p.price / 100),
      compareAtRupees: p.compareAt != null ? String(p.compareAt / 100) : '',
      icon: p.icon,
      image: p.image ?? '',
      images: (p.images ?? []).slice(0, MAX_PHOTOS),
      features: [...p.features],
      active: p.active,
      stock: String(p.stock),
    })
    setFeatureDraft('')
    setSchemaRows(schema.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })))
    setOptionDrafts(schema.map((f) => (f.options ?? []).join(', ')))
    setSchemaOpen(false)
    setDialogOpen(true)
  }

  function addFeature() {
    const value = featureDraft.trim()
    if (!value || form.features.length >= 8) return
    setForm((f) => ({ ...f, features: [...f.features, value] }))
    setFeatureDraft('')
  }

  function updateSchemaRow(idx: number, patch: Partial<DetailField>) {
    setSchemaRows((rows) => rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)))
  }

  /** Key follows the label until the admin edits it manually. */
  function updateSchemaLabel(idx: number, label: string) {
    setSchemaRows((rows) =>
      rows.map((r, i) => {
        if (i !== idx) return r
        const next: DetailField = { ...r, label }
        if (!r.key || r.key === slugKey(r.label)) next.key = slugKey(label)
        return next
      })
    )
  }

  function updateOptionDraft(idx: number, draft: string) {
    setOptionDrafts((drafts) => drafts.map((v, i) => (i === idx ? draft : v)))
  }

  function addSchemaRow() {
    if (schemaRows.length >= MAX_SCHEMA_FIELDS) return
    setSchemaRows((rows) => [...rows, { label: '', key: '', type: 'text', required: false }])
    setOptionDrafts((drafts) => [...drafts, ''])
  }

  function removeSchemaRow(idx: number) {
    setSchemaRows((rows) => rows.filter((_, i) => i !== idx))
    setOptionDrafts((drafts) => drafts.filter((_, i) => i !== idx))
  }

  function buildDetailsSchema(): DetailField[] {
    return schemaRows
      .map((r, i) => ({
        label: r.label.trim(),
        key: slugKey(r.key || r.label),
        type: r.type,
        required: r.required,
        placeholder: r.placeholder?.trim() || undefined,
        help: r.help?.trim() || undefined,
        options:
          r.type === 'select'
            ? (optionDrafts[i] ?? '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : undefined,
      }))
      .filter((r) => r.label && r.key)
      .slice(0, MAX_SCHEMA_FIELDS)
  }

  function validate(): string | null {
    if (form.name.trim().length < 2) return 'Name needs at least 2 characters.'
    if (form.description.trim().length < 4) return 'Description needs at least 4 characters.'
    // Number('') === 0 - an EMPTY price must not silently create a Rs 0
    // product, and compareAt must stay above price or the discount badge
    // shows a nonsensical/negative discount.
    const price = Number(form.priceRupees)
    if (form.priceRupees.trim() === '' || !Number.isFinite(price) || price <= 0) {
      return 'Enter a valid price above Rs 0.'
    }
    if (form.compareAtRupees.trim() !== '') {
      const compareAt = Number(form.compareAtRupees)
      if (!Number.isFinite(compareAt) || compareAt <= price) {
        return 'Compare-at price must be HIGHER than the selling price (or left empty).'
      }
    }
    const stock = Number(form.stock)
    if (form.stock.trim() === '' || !Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock)) {
      return 'Stock must be a whole number of 0 or more.'
    }
    return null
  }

  async function save() {
    const problem = validate()
    if (problem) {
      toast.error(problem)
      return
    }
    const detailsSchema = buildDetailsSchema()
    if (detailsSchema.some((f) => f.type === 'select' && (f.options?.length ?? 0) === 0)) {
      toast.error('Select fields need at least one option')
      return
    }
    setSaving(true)
    // Primary photo (first of the gallery) doubles as the card image.
    const primary = form.images[0] ?? form.image.trim() ?? ''
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Math.round(Number(form.priceRupees) * 100),
      compareAt:
        form.compareAtRupees.trim() === '' ? null : Math.round(Number(form.compareAtRupees) * 100),
      icon: form.icon.trim() || 'qr-code',
      image: primary || null,
      images: form.images,
      features: form.features,
      detailsSchema,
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
            <Button className="liquid-btn liquid-btn-primary h-9" onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New product
            </Button>
          ) : null
        }
      />

      {/* Inventory at a glance - 3D glass stat strip */}
      {!loading && !error ? (
        <Reveal3D delay={0.05} lift={34} amount={10}>
          <div className="fx-aurora relative overflow-hidden rounded-2xl border border-line bg-card p-4 sm:p-5">
            <FloatingOrbs count={4} className="opacity-50" />
            <Float3D y={6} className="absolute right-4 top-4 hidden sm:block">
              <span
                aria-hidden
                className="glass-chip neon-teal flex h-10 w-10 items-center justify-center rounded-xl text-brand"
              >
                <Boxes className="h-5 w-5" aria-hidden />
              </span>
            </Float3D>
            <h2 className="font-display text-sm font-semibold text-ink">Inventory at a glance</h2>
            <motion.span
              aria-hidden
              className="mt-1.5 block h-[2px] w-16 origin-left rounded-full bg-gradient-to-r from-brand to-cyan"
              initial={reduce ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.15, ease: EASE_OUT }}
            />
            <Stagger className="mt-4 grid grid-cols-3 gap-3" firstDelay={0.15}>
              <StaggerItem className="h-full">
                <Tilt3D max={7} className="h-full">
                  <div className="fx-tile h-full border border-line bg-muted/40 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-soft">Listed</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
                      <Counter value={products.length} />
                    </p>
                  </div>
                </Tilt3D>
              </StaggerItem>
              <StaggerItem className="h-full">
                <Tilt3D max={7} className="h-full">
                  <div className="fx-tile fx-ring h-full border border-brand/30 bg-accent/40 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-brand-strong">Active</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums text-brand-strong">
                      <Counter value={activeCount} />
                    </p>
                  </div>
                </Tilt3D>
              </StaggerItem>
              <StaggerItem className="h-full">
                <Tilt3D max={7} className="h-full">
                  <div className="fx-tile h-full border border-line bg-muted/40 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-soft">Disabled</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
                      <Counter value={products.length - activeCount} />
                    </p>
                  </div>
                </Tilt3D>
              </StaggerItem>
            </Stagger>
          </div>
        </Reveal3D>
      ) : null}

      {loading && !data ? (
        <Reveal y={14}>
          <TableSkeleton rows={5} cols={6} />
        </Reveal>
      ) : error ? (
        <Reveal y={14}>
          <LoadError message={error} onRetry={refresh} />
        </Reveal>
      ) : products.length === 0 ? (
        <Reveal y={14}>
          <EmptyState
            icon={<PackageOpen className="h-5 w-5" aria-hidden />}
            title="No products yet"
            description="Create the QR kits and cards you want to sell in the store."
            action={
              canManage ? (
                <Button size="sm" className="liquid-btn liquid-btn-primary" onClick={openCreate}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Create first product
                </Button>
              ) : null
            }
          />
        </Reveal>
      ) : (
        <Reveal3D delay={0.1} lift={44} amount={12}>
        <div className="liquid-glass overflow-hidden rounded-xl">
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
        </Reveal3D>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!saving) setDialogOpen(open) }}>
        <DialogContent className="max-h-[96dvh] w-[calc(100%-0.75rem)] max-w-[calc(100%-0.75rem)] overflow-y-auto p-4 thin-scroll sm:max-h-[92vh] sm:max-w-lg sm:p-6">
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

            <div className="glass-chip space-y-2 rounded-xl p-3.5">
              <Label>Product photos ({form.images.length}/{MAX_PHOTOS})</Label>
              <p className="text-xs text-ink-soft">
                Upload from your device or paste web URLs. The first photo is the storefront cover - tap “Make cover” (star) on any thumbnail to promote it.
              </p>
              {/* Upload + URL row */}
              <div className="flex flex-wrap items-center gap-2">
                <label
                  className={cn(
                    'liquid-btn liquid-btn-ghost h-10 cursor-pointer px-4 text-sm',
                    (form.images.length >= MAX_PHOTOS || uploadingPhotos) && 'pointer-events-none opacity-50',
                  )}
                >
                  <Upload className="h-4 w-4" aria-hidden />
                  Upload photos
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    disabled={form.images.length >= MAX_PHOTOS || uploadingPhotos}
                    onChange={(e) => {
                      void handlePhotoFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
                {uploadingPhotos && photoProgress ? (
                  <span className="flex items-center gap-1.5 text-xs text-ink-soft" role="status" aria-live="polite">
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    Optimising photo {photoProgress.done} of {photoProgress.total}...
                  </span>
                ) : null}
              </div>
              <div className="flex gap-2">
                <Input
                  id="p-image"
                  value={photoUrlDraft}
                  onChange={(e) => setPhotoUrlDraft(e.target.value)}
                  placeholder="...or paste an image URL and press Add"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void addPhotoUrl()
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 shrink-0"
                  disabled={!photoUrlDraft.trim() || form.images.length >= MAX_PHOTOS || probingUrl}
                  onClick={() => void addPhotoUrl()}
                >
                  {probingUrl ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
                  ) : (
                    <ImagePlus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  )}
                  {probingUrl ? 'Checking' : 'Add'}
                </Button>
              </div>
              {/* Gallery preview grid — thumbnails cascade in with Stagger */}
              {form.images.length > 0 ? (
                <Stagger className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" step={0.04}>
                  {form.images.map((src, i) => (
                    <StaggerItem
                      key={`${i}-${src.slice(-16)}`}
                      className={cn(
                        'group relative overflow-hidden rounded-xl border bg-muted/30 p-1.5 transition-all',
                        i === 0 ? 'border-brand/60 shadow-[0_0_18px_-6px_rgba(20,217,194,0.55)]' : 'border-line hover:border-brand/40',
                      )}
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-background">
                        <img src={src} alt={`${form.name || 'Product'} photo ${i + 1}`} className="size-full object-cover" />
                        {i === 0 ? (
                          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#04202a] shadow-[0_0_14px_-2px_rgba(20,217,194,0.9)]">
                            <Star className="size-3 fill-current" aria-hidden /> Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => makeCover(i)}
                            aria-label={`Make photo ${i + 1} the cover`}
                            className="absolute inset-0 flex items-center justify-center gap-1.5 bg-[#0a1424]/65 text-xs font-semibold text-white opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                          >
                            <Star className="size-3.5" aria-hidden /> Set as cover
                          </button>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        {i === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-brand">
                            <Star className="size-3 fill-current" aria-hidden /> Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => makeCover(i)}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink-soft transition-colors hover:text-brand"
                          >
                            <Star className="size-3" aria-hidden /> Make cover
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove photo ${i + 1}`}
                          onClick={() => removePhoto(i)}
                          className="flex size-6 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-red-500/10 hover:text-red-600"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </StaggerItem>
                  ))}
                </Stagger>
              ) : (
                <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-line bg-muted/20 p-3 text-xs text-ink-soft">
                  <ImagePlus className="size-4 shrink-0 text-brand" aria-hidden />
                  No photos yet - the storefront card will show the product icon until you add one.
                </div>
              )}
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

            <div className="glass-chip space-y-1.5 rounded-xl p-3.5">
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

            {/* Customisation form builder */}
            <Collapsible
              open={schemaOpen}
              onOpenChange={setSchemaOpen}
              className="glass-chip rounded-xl"
            >
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-3.5 py-3 text-left"
                  aria-expanded={schemaOpen}
                >
                  <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    <Settings2 className="h-4 w-4 text-brand" aria-hidden />
                    Customisation form
                    <span className="font-normal text-ink-soft">
                      {schemaRows.length} field{schemaRows.length === 1 ? '' : 's'}
                    </span>
                  </span>
                  <ChevronDown
                    className={cn('h-4 w-4 text-ink-soft transition-transform', schemaOpen && 'rotate-180')}
                    aria-hidden
                  />
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="border-t border-line px-3.5 py-3">
                <p className="text-xs text-ink-soft">
                  Extra fields customers fill in when registering a QR for this product.
                </p>
                {schemaRows.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed px-3 py-2.5 text-xs text-ink-soft">
                    No custom fields yet - customers use the standard owner contact form.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-3">
                    {schemaRows.map((row, idx) => (
                      <li key={idx} className="space-y-2.5 rounded-lg border border-line bg-muted/30 p-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-ink-soft"
                            aria-hidden
                          >
                            {idx + 1}
                          </span>
                          <Input
                            aria-label={`Field ${idx + 1} label`}
                            value={row.label}
                            onChange={(e) => updateSchemaLabel(idx, e.target.value)}
                            placeholder="Label e.g. Alternate phone"
                            className="h-9 flex-1"
                          />
                          <button
                            type="button"
                            aria-label={`Remove field ${row.label || idx + 1}`}
                            onClick={() => removeSchemaRow(idx)}
                            className="rounded p-1.5 text-ink-soft hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-[11px] text-ink-soft">Key</Label>
                            <Input
                              aria-label={`Field ${idx + 1} key`}
                              value={row.key}
                              onChange={(e) => updateSchemaRow(idx, { key: e.target.value })}
                              placeholder="alternate_phone"
                              className="h-9 font-mono text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-ink-soft">Type</Label>
                            <Select
                              value={row.type}
                              onValueChange={(v) => updateSchemaRow(idx, { type: v as DetailField['type'] })}
                            >
                              <SelectTrigger aria-label={`Field ${idx + 1} type`} className="h-9">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {FIELD_TYPES.map((t) => (
                                  <SelectItem key={t} value={t}>
                                    {t}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-ink-soft">Placeholder</Label>
                            <Input
                              aria-label={`Field ${idx + 1} placeholder`}
                              value={row.placeholder ?? ''}
                              onChange={(e) => updateSchemaRow(idx, { placeholder: e.target.value })}
                              placeholder="Optional"
                              className="h-9"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-ink-soft">Help text</Label>
                            <Input
                              aria-label={`Field ${idx + 1} help text`}
                              value={row.help ?? ''}
                              onChange={(e) => updateSchemaRow(idx, { help: e.target.value })}
                              placeholder="Optional"
                              className="h-9"
                            />
                          </div>
                          {row.type === 'select' ? (
                            <div className="col-span-2 space-y-1">
                              <Label className="text-[11px] text-ink-soft">Options (comma-separated)</Label>
                              <Input
                                aria-label={`Field ${idx + 1} options`}
                                value={optionDrafts[idx] ?? ''}
                                onChange={(e) => updateOptionDraft(idx, e.target.value)}
                                placeholder="Red, Blue, Black"
                                className="h-9"
                              />
                            </div>
                          ) : null}
                        </div>
                        <label className="flex items-center gap-2 text-xs text-ink-soft">
                          <Checkbox
                            checked={row.required === true}
                            onCheckedChange={(v) => updateSchemaRow(idx, { required: v === true })}
                            aria-label={`Field ${idx + 1} required`}
                          />
                          Required field
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 h-8 w-full border-dashed"
                  onClick={addSchemaRow}
                  disabled={schemaRows.length >= MAX_SCHEMA_FIELDS}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  {schemaRows.length >= MAX_SCHEMA_FIELDS ? 'Maximum 12 fields' : 'Add field'}
                </Button>
              </CollapsibleContent>
            </Collapsible>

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
            <Button variant="outline" disabled={saving} className="liquid-btn liquid-btn-ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary" onClick={save} disabled={saving || uploadingPhotos}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              {uploadingPhotos ? 'Finishing photos...' : editing ? 'Save changes' : 'Create product'}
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
