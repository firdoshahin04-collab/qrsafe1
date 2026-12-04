'use client'

import { useState } from 'react'
import {
  BarChart3,
  Boxes,
  ClipboardList,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  QrCode,
  Settings,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
  Users,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { BrandMark } from '@/components/shared/brand-mark'
import { apiDelete, clearSessionToken } from '@/lib/use-api'
import { PERMISSIONS } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { AdminSession, useAdminSession } from './context'
import { PageTransition, ScrollProgress, FloatingOrbs } from '@/components/shared/app-fx'
import { AutoFx } from '@/components/shared/auto-fx'
import ThemeToggle from '@/components/marketing/theme-toggle'
import OverviewView from './views/overview'
import CustomersView from './views/customers'
import QrsView from './views/qrs'
import ProductsView from './views/products'
import InventoryView from './views/inventory'
import OrdersView from './views/orders'
import PaymentsView from './views/payments'
import SupportView from './views/support'
import SecurityView from './views/security'
import StaffView from './views/staff'
import AuditLogsView from './views/audit-logs'
import AnalyticsView from './views/analytics'
import SettingsView from './views/settings'

export type AdminViewKey =
  | 'overview'
  | 'customers'
  | 'qrs'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'payments'
  | 'support'
  | 'security'
  | 'staff'
  | 'audit'
  | 'analytics'
  | 'settings'

interface NavItem {
  key: AdminViewKey
  label: string
  icon: typeof LayoutDashboard
  permission: string
  group: string
}

const NAV: NavItem[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard, permission: 'dashboard.view', group: 'Monitor' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, permission: 'analytics.view', group: 'Monitor' },
  { key: 'customers', label: 'Customers', icon: Users, permission: 'customers.view', group: 'Operate' },
  { key: 'qrs', label: 'QR Identities', icon: QrCode, permission: 'qrs.view', group: 'Operate' },
  { key: 'products', label: 'Products', icon: Package, permission: 'products.view', group: 'Operate' },
  { key: 'inventory', label: 'Inventory', icon: Boxes, permission: PERMISSIONS.PRODUCTS_VIEW, group: 'Operate' },
  { key: 'orders', label: 'Orders', icon: ClipboardList, permission: 'orders.view', group: 'Operate' },
  { key: 'payments', label: 'Payments', icon: Wallet, permission: 'payments.view', group: 'Operate' },
  { key: 'support', label: 'Support', icon: LifeBuoy, permission: 'support.view', group: 'Operate' },
  { key: 'security', label: 'Security', icon: ShieldAlert, permission: 'security.view', group: 'Govern' },
  { key: 'staff', label: 'Staff', icon: UsersRound, permission: 'staff.view', group: 'Govern' },
  { key: 'audit', label: 'Audit Logs', icon: History, permission: 'audit.view', group: 'Govern' },
  { key: 'settings', label: 'Settings', icon: Settings, permission: 'settings.view', group: 'Govern' },
]

const GROUP_ORDER = ['Monitor', 'Operate', 'Govern']

const VIEW_TITLES: Record<AdminViewKey, string> = {
  overview: 'Overview',
  customers: 'Customers',
  qrs: 'QR Identities',
  products: 'Products',
  inventory: 'Inventory',
  orders: 'Orders',
  payments: 'Payments',
  support: 'Support',
  security: 'Security',
  staff: 'Staff',
  audit: 'Audit Logs',
  analytics: 'Analytics',
  settings: 'Settings',
}

/**
 * Admin console shell — full iPhone-style liquid glass.
 *
 * VISIBILITY RULE (owner-reported bug: sidebar options rendered invisible on
 * the phone sheet): every colour here is a THEME-ADAPTIVE semantic token
 * (text-ink / text-ink-soft / bg-card / border-line) that flips with the
 * active theme. Nothing assumes a dark background, so items can never fade
 * into a white panel again. Active items carry a solid brand gradient pill
 * that stays high-contrast in BOTH themes.
 */
export default function AdminShell({ admin }: { admin: AdminSession }) {
  const [active, setActive] = useState<AdminViewKey>('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const { signOut } = useAdminSession()

  const allowed = NAV.filter((item) => admin.permissions.includes(item.permission))

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await apiDelete('/api/admin/auth/login')
    } catch (e) {
      // Expired/invalid session: the server may 401 this call. The local
      // sign-out MUST still happen (previously a 401 trapped the admin on a
      // dead console with no way back to the login screen).
      toast.error(e instanceof Error ? e.message : 'Could not sign out cleanly')
    } finally {
      clearSessionToken()
      setSigningOut(false)
      signOut()
    }
  }

  function renderView() {
    switch (active) {
      case 'overview':
        return <OverviewView onNavigate={setActive} />
      case 'customers':
        return <CustomersView />
      case 'qrs':
        return <QrsView />
      case 'products':
        return <ProductsView />
      case 'inventory':
        return <InventoryView />
      case 'orders':
        return <OrdersView />
      case 'payments':
        return <PaymentsView />
      case 'support':
        return <SupportView />
      case 'security':
        return <SecurityView />
      case 'staff':
        return <StaffView />
      case 'audit':
        return <AuditLogsView />
      case 'analytics':
        return <AnalyticsView />
      case 'settings':
        return <SettingsView />
      default:
        return null
    }
  }

  const navList = (
    <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4 thin-scroll">
      {GROUP_ORDER.map((group) => {
        const items = allowed.filter((i) => i.group === group)
        if (items.length === 0) return null
        return (
          <div key={group} className="mb-5">
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {group}
            </p>
            <ul className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon
                const isActive = active === item.key
                return (
                  <li key={item.key}>
                    <button
                      onClick={() => {
                        setActive(item.key)
                        setMobileNavOpen(false)
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group relative flex h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-[13px] transition-all duration-300 hover:translate-x-1',
                        isActive
                          ? 'bg-gradient-to-r from-brand to-cyan text-white font-semibold shadow-[0_10px_26px_-10px_rgba(18,184,166,0.65)]'
                          : 'text-ink-soft hover:bg-muted hover:text-ink',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110',
                          isActive ? 'text-white' : 'text-ink-soft',
                        )}
                        aria-hidden
                      />
                      <span className="truncate">{item.label}</span>
                      {isActive ? (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" aria-hidden />
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      {allowed.length === 0 ? (
        <p className="px-2.5 text-xs text-ink-soft">No sections available for your role.</p>
      ) : null}
    </nav>
  )

  const adminCard = (
    <div className="border-t border-line p-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-cyan text-xs font-bold text-white shadow-[0_6px_16px_-6px_rgba(18,184,166,0.7)]">
          {admin.name.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-ink">{admin.name}</p>
          <p className="truncate text-[11px] text-ink-soft">{admin.roleLabel || admin.role}</p>
        </div>
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Sign out"
          title="Sign out"
          className="rounded-lg p-2 text-ink-soft transition-colors hover:bg-muted hover:text-ink disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  )

  const brandHeader = (
    <div className="flex items-center gap-2.5 px-4 py-4">
      <BrandMark className="h-7 w-7 text-ink" />
      <div>
        <p className="font-display text-[15px] font-semibold leading-none tracking-tight text-ink">
          QR<span className="text-brand">Safe</span>
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-ink-soft">Admin Console</p>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-transparent">
      <ScrollProgress />
      {/* Desktop sidebar — real liquid glass panel over the fx canvas */}
      <aside className="liquid-glass liquid-edge-y liquid-edge-l fixed inset-y-0 left-0 z-30 hidden w-60 flex-col lg:flex">
        <FloatingOrbs count={6} className="opacity-60" />
        {brandHeader}
        {navList}
        {adminCard}
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen w-full flex-col lg:pl-60">
        {/* Top bar — liquid glass strip with neon hairline */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-card/85 px-4 backdrop-blur-xl sm:px-6">
          <span aria-hidden className="fx-divider pointer-events-none absolute inset-x-0 bottom-0 h-px" />
          {/* Mobile nav */}
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
                <Menu className="h-5 w-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="liquid-glass liquid-edge-y liquid-edge-l w-72 p-0"
            >
              <div className="flex h-full flex-col">
                {brandHeader}
                {navList}
                {adminCard}
              </div>
              <SheetTitle className="sr-only">Admin navigation</SheetTitle>
            </SheetContent>
          </Sheet>

          <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">
            {VIEW_TITLES[active]}
          </h2>
          <span className="ml-auto hidden items-center gap-2 sm:flex">
            {/* Same light/night switch as the marketing navbar - one theme
                across the whole product. */}
            <ThemeToggle className="mr-1" />
            <span className="text-[13px] font-medium text-ink">{admin.name}</span>
            <Badge
              variant="outline"
              className="liquid-chip border-brand/30 text-[11px] text-brand-strong"
            >
              <Sparkles className="mr-1 h-3 w-3" aria-hidden />
              {admin.roleLabel || admin.role}
            </Badge>
          </span>
          <Button
            variant="outline"
            size="sm"
            className="liquid-btn liquid-btn-ghost h-8 border-line text-ink-soft"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Logout
          </Button>
        </header>

        {admin.mustChangePw ? (
          <div className="flex items-start gap-2 border-b border-warn/30 bg-orange-50 px-4 py-2.5 text-[13px] text-orange-800 sm:px-6">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden />
            <span>
              You are using a temporary password. Ask the platform owner to issue a permanent credential.
            </span>
          </div>
        ) : null}

        <main className="relative flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AutoFx />
          <div className="relative mx-auto w-full max-w-6xl">
            <PageTransition viewKey={active}>{renderView()}</PageTransition>
          </div>
        </main>
      </div>
    </div>
  )
}
