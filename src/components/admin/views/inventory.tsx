'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Backpack,
  Baby,
  Boxes,
  Building2,
  HeartHandshake,
  Loader2,
  Minus,
  Package,
  PackageOpen,
  PackagePlus,
  PackageX,
  Plus,
  QrCode,
  Siren,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { MetricCard } from '@/components/shared/metric-card'
import { Reveal, RevealSide } from '@/components/shared/reveal'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { apiPatch, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, fmtINR, LoadError, Pager, TableSkeleton } from '../kit'

interface AdminProduct {
  id: string
  name: string
  slug: string
  category: string
  price: number
  image: string | null
  icon: string
  active: boolean
  stock: number
}

interface InventorySummary {
  totalProducts: number
  activeProducts: number
  outOfStock: number
  lowStock: number
  totalUnits: number
  stockValuePaise: number
  threshold: number
}

interface InventoryData {
  summary: InventorySummary
}

const PAGE_SIZE = 10

type StockTone = 'good' | 'warn' | 'danger'

/* Mirrors the marketing storefront icon keys (package fallback). */
const TILE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'user-round': UserRound,
  backpack: Backpack,
  users: UserRound,
  siren: Siren,
  'heart-handshake': HeartHandshake,
  baby: Baby,
  'building-2': Building2,
}

function ProductIconTile({ name }: { name: string }) {
  const Icon = TILE_ICONS[name] ?? Package
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-accent text-brand-strong">
      {name === 'qr-code' ? <QrCode className="h-4 w-4" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
    </span>
  )
}

function stockTone(stock: number, threshold: number): StockTone {
  if (stock <= 0) return 'danger'
  if (stock <= threshold) return 'warn'
  return 'good'
}

const STOCK_DOT: Record<StockTone, string> = {
  good: 'bg-emerald-500',
  warn: 'bg-amber-500',
  danger: 'bg-red-500',
}

const CATEGORY_LABELS: Record<string, string> = {
  PERSONAL: 'Personal',
  LOST_ITEM: 'Lost & found',
  FAMILY: 'Family',
  EMERGENCY_CARD: 'Emergency',
  SENIOR: 'Seniors',
  CHILD: 'Children',
  CUSTOM: 'Organisations',
}

export default function InventoryView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('products.manage')
  const reduce = useReducedMotion()

  const productsApi = useApi<{ products: AdminProduct[] }>('/api/admin/products')
  const inventoryApi = useApi<InventoryData>('/api/admin/inventory')

  const [tab, setTab] = useState<'all' | 'low' | 'out'>('all')
  const [page, setPage] = useState(1)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [restockTarget, setRestockTarget] = useState<AdminProduct | null>(null)
  const [restockQty, setRestockQty] = useState('10')
  const [restockNote, setRestockNote] = useState('')
  const [restocking, setRestocking] = useState(false)

  const products = productsApi.data?.products ?? []
  const summary = inventoryApi.data?.summary
  const threshold = summary?.threshold ?? 0

  const lowStockList = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= threshold),
    [products, threshold]
  )
  const outOfStockList = useMemo(() => products.filter((p) => p.stock <= 0), [products])

  const listed = useMemo(() => {
    if (tab === 'low') return lowStockList
    if (tab === 'out') return outOfStockList
    return products
  }, [tab, lowStockList, outOfStockList, products])

  const pages = Math.max(1, Math.ceil(listed.length / PAGE_SIZE))
  const safePage = Math.min(page, pages)
  const pageRows = useMemo(
    () => listed.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [listed, safePage]
  )

  useEffect(() => {
    setPage(1)
  }, [tab])

  function refreshAll() {
    productsApi.refresh()
    inventoryApi.refresh()
  }

  async function adjustStock(p: AdminProduct, delta: number) {
    if (!canManage || busyId) return
    if (p.stock + delta < 0) {
      toast.error('Stock cannot go below zero')
      return
    }
    setBusyId(p.id)
    try {
      await apiPatch('/api/admin/products', {
        id: p.id,
        stockDelta: delta,
        reason: delta > 0 ? `Manual adjust +${delta}` : `Manual adjust ${delta}`,
      })
      toast.success(`${p.name}: stock ${delta > 0 ? '+' : ''}${delta} (now ${p.stock + delta})`)
      refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Stock update failed')
    } finally {
      setBusyId(null)
    }
  }

  function openRestock(p: AdminProduct) {
    setRestockTarget(p)
    setRestockQty('10')
    setRestockNote('')
  }

  async function submitRestock() {
    if (!restockTarget) return
    const qty = Math.round(Number(restockQty))
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error('Enter a restock quantity of at least 1')
      return
    }
    setRestocking(true)
    try {
      await apiPatch('/api/admin/products', {
        id: restockTarget.id,
        stockDelta: qty,
        reason: restockNote.trim() || 'Restock',
      })
      toast.success(`${restockTarget.name}: +${qty} units received`)
      setRestockTarget(null)
      refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Restock failed')
    } finally {
      setRestocking(false)
    }
  }

  const loading = (productsApi.loading && !productsApi.data) || (inventoryApi.loading && !inventoryApi.data)
  const loadError = productsApi.error ?? inventoryApi.error

  const cards = [
    {
      label: 'Total products',
      value: summary?.totalProducts ?? 0,
      icon: <Boxes className="h-4 w-4" aria-hidden />,
      tone: 'default' as const,
      hint: `${summary?.activeProducts ?? 0} active`,
    },
    {
      label: 'Low stock',
      value: summary?.lowStock ?? 0,
      icon: <Package className="h-4 w-4" aria-hidden />,
      tone: (summary?.lowStock ?? 0) > 0 ? ('warn' as const) : ('good' as const),
      hint: `At or below ${threshold} units`,
    },
    {
      label: 'Out of stock',
      value: summary?.outOfStock ?? 0,
      icon: <PackageX className="h-4 w-4" aria-hidden />,
      tone: (summary?.outOfStock ?? 0) > 0 ? ('danger' as const) : ('good' as const),
      hint: 'Needs restocking',
    },
    {
      label: 'Total units',
      value: summary?.totalUnits ?? 0,
      icon: <PackagePlus className="h-4 w-4" aria-hidden />,
      tone: 'default' as const,
      hint: 'Across all products',
    },
    {
      label: 'Stock value',
      value: fmtINR(summary?.stockValuePaise ?? 0),
      icon: <Boxes className="h-4 w-4" aria-hidden />,
      tone: 'brand' as const,
      hint: 'Units x price',
    },
  ]

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Inventory"
        description={`Stock levels across ${products.length} products. Low stock alert at ${threshold} units or below.`}
      />

      {loading ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/60" />
            ))}
          </div>
          <TableSkeleton rows={6} cols={6} />
        </>
      ) : loadError ? (
        <LoadError message={loadError} onRetry={refreshAll} />
      ) : (
        <>
          {/* Metric cards */}
          <motion.div
            className="grid grid-cols-2 gap-3 md:grid-cols-5"
            initial={reduce ? false : 'hidden'}
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.05 } } }}
          >
            {cards.map((c) => (
              <motion.div
                key={c.label}
                variants={{
                  hidden: reduce ? { opacity: 1 } : { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              >
                <MetricCard
                  label={c.label}
                  value={c.value}
                  icon={c.icon}
                  tone={c.tone}
                  hint={c.hint}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Stock tabs */}
          <RevealSide direction="left" delay={0.08} distance={44}>
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList aria-label="Inventory filters">
              <TabsTrigger value="all">All products ({products.length})</TabsTrigger>
              <TabsTrigger value="low">
                Low stock ({lowStockList.length})
              </TabsTrigger>
              <TabsTrigger value="out">
                Out of stock ({outOfStockList.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
          </RevealSide>

          {listed.length === 0 ? (
            <EmptyState
              icon={
                tab === 'out' ? (
                  <PackageX className="h-5 w-5" aria-hidden />
                ) : (
                  <PackageOpen className="h-5 w-5" aria-hidden />
                )
              }
              title={
                tab === 'all'
                  ? 'No products yet'
                  : tab === 'low'
                    ? 'No low stock products'
                    : 'Nothing is out of stock'
              }
              description={
                tab === 'all'
                  ? 'Create products in the Products section to start tracking inventory.'
                  : tab === 'low'
                    ? `Every product is above the ${threshold} unit threshold.`
                    : 'All products have stock available.'
              }
            />
          ) : (
            <>
              <Reveal delay={0.12} y={18}>
              <div className="overflow-hidden rounded-xl border border-line bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="pl-4">Product</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-4 text-right">Quick actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageRows.map((p) => {
                      const tone = stockTone(p.stock, threshold)
                      const busy = busyId === p.id
                      return (
                        <TableRow key={p.id} className="h-12">
                          <TableCell className="pl-4">
                            <div className="flex items-center gap-3">
                              {p.image ? (
                                <img
                                  src={p.image}
                                  alt=""
                                  className="h-9 w-9 shrink-0 rounded-lg border border-line object-cover"
                                />
                              ) : (
                                <ProductIconTile name={p.icon} />
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-medium text-ink">{p.name}</p>
                                <p className="truncate font-mono text-[11px] text-ink-soft">{p.slug}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-secondary text-[11px] text-ink-soft">
                              {CATEGORY_LABELS[p.category] ?? p.category.replaceAll('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-[13px] font-medium tabular-nums text-ink">
                            {fmtINR(p.price)}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center gap-2">
                              <span
                                className={cn('h-2 w-2 rounded-full', STOCK_DOT[tone])}
                                aria-hidden
                              />
                              <span
                                className={cn(
                                  'text-sm font-bold tabular-nums',
                                  tone === 'danger' ? 'text-red-600' : tone === 'warn' ? 'text-orange-700' : 'text-ink'
                                )}
                              >
                                {p.stock}
                              </span>
                              {tone !== 'good' ? (
                                <span className="text-[11px] font-medium text-ink-soft">
                                  {tone === 'danger' ? 'out' : 'low'}
                                </span>
                              ) : null}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 text-xs font-medium',
                                p.active ? 'text-emerald-700' : 'text-ink-soft'
                              )}
                            >
                              <span
                                className={cn('h-1.5 w-1.5 rounded-full', p.active ? 'bg-good' : 'bg-ink-soft/50')}
                                aria-hidden
                              />
                              {p.active ? 'Active' : 'Disabled'}
                            </span>
                          </TableCell>
                          <TableCell className="pr-4">
                            {canManage ? (
                              <span className="flex items-center justify-end gap-1">
                                <span className="inline-flex items-center rounded-lg border border-line">
                                  <StockStep
                                    label={`Decrease stock of ${p.name} by 10`}
                                    disabled={busy || p.stock < 10}
                                    onClick={() => adjustStock(p, -10)}
                                    icon={<Minus className="h-3 w-3" aria-hidden />}
                                    text="10"
                                  />
                                  <StockStep
                                    label={`Decrease stock of ${p.name} by 1`}
                                    disabled={busy || p.stock <= 0}
                                    onClick={() => adjustStock(p, -1)}
                                    icon={<Minus className="h-3 w-3" aria-hidden />}
                                    text="1"
                                  />
                                  <span className="w-8 text-center text-[13px] font-semibold tabular-nums text-ink">
                                    {busy ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" aria-hidden /> : p.stock}
                                  </span>
                                  <StockStep
                                    label={`Increase stock of ${p.name} by 1`}
                                    disabled={busy}
                                    onClick={() => adjustStock(p, 1)}
                                    icon={<Plus className="h-3 w-3" aria-hidden />}
                                    text="1"
                                  />
                                  <StockStep
                                    label={`Increase stock of ${p.name} by 10`}
                                    disabled={busy}
                                    onClick={() => adjustStock(p, 10)}
                                    icon={<Plus className="h-3 w-3" aria-hidden />}
                                    text="10"
                                  />
                                </span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 border-brand/30 text-brand-strong hover:bg-accent"
                                  disabled={busy}
                                  onClick={() => openRestock(p)}
                                >
                                  <PackagePlus className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Restock
                                </Button>
                              </span>
                            ) : (
                              <span className="text-xs text-ink-soft">Read only</span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              </Reveal>
              <Pager page={safePage} pages={pages} total={listed.length} onChange={setPage} />
            </>
          )}
        </>
      )}

      {/* Restock dialog */}
      <Dialog
        open={!!restockTarget}
        onOpenChange={(open) => {
          if (!restocking) setRestockTarget(open ? restockTarget : null)
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Restock {restockTarget?.name}</DialogTitle>
            <DialogDescription>
              Adds units to the current stock of {restockTarget?.stock ?? 0}. The reason is recorded in the audit log.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="restock-qty">Quantity received</Label>
              <Input
                id="restock-qty"
                inputMode="numeric"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                placeholder="10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="restock-note">Note (optional)</Label>
              <Textarea
                id="restock-note"
                value={restockNote}
                onChange={(e) => setRestockNote(e.target.value)}
                placeholder="e.g. Supplier delivery #4821"
                className="min-h-16"
              />
              <p className="text-xs text-ink-soft">
                Defaults to &quot;Restock&quot; when left empty.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={restocking} onClick={() => setRestockTarget(null)}>
              Cancel
            </Button>
            <Button onClick={submitRestock} disabled={restocking}>
              {restocking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              Add {restockQty || 0} units
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StockStep({
  label,
  disabled,
  onClick,
  icon,
  text,
}: {
  label: string
  disabled?: boolean
  onClick: () => void
  icon: React.ReactNode
  text: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-9 items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold text-ink-soft transition-colors first:rounded-l-lg last:rounded-r-lg hover:bg-accent hover:text-brand-strong disabled:opacity-40 disabled:hover:bg-transparent"
    >
      {icon}
      {text}
    </button>
  )
}
