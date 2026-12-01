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
      clearSessionToken()
      signOut()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not sign out')
    } finally {
      setSigningOut(false)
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
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/30">
              {group}
            </p>
            <ul className="space-y-0.5">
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
                        'flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-all duration-300 hover:translate-x-1',
                        isActive
                          ? 'bg-night-surface text-white font-medium shadow-[0_10px_26px_-14px_rgba(20,217,194,0.6)]'
                          : 'text-white/55 hover:bg-white/5 hover:text-white'
                      )}
                    >
                      <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-brand' : 'text-white/40')} aria-hidden />
                      <span className="truncate">{item.label}</span>
                      {isActive ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" aria-hidden /> : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      {allowed.length === 0 ? (
        <p className="px-2.5 text-xs text-white/40">No sections available for your role.</p>
      ) : null}
    </nav>
  )

  const adminCard = (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/20 text-xs font-semibold text-brand">
          {admin.name.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-white">{admin.name}</p>
          <p className="truncate text-[11px] text-white/45">{admin.roleLabel || admin.role}</p>
        </div>
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Sign out"
          title="Sign out"
          className="rounded-md p-2 text-white/50 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-transparent">
      <ScrollProgress />
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-white/10 bg-night/90 backdrop-blur-xl lg:flex">
        <FloatingOrbs count={6} className="opacity-70" />
        <div className="flex items-center gap-2.5 px-4 py-4">
          <BrandMark className="h-7 w-7 text-white" />
          <div>
            <p className="font-display text-[15px] font-semibold leading-none tracking-tight text-white">
              QR<span className="text-brand">Safe</span>
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-white/35">Admin Console</p>
          </div>
        </div>
        {navList}
        {adminCard}
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen w-full flex-col lg:pl-56">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6">
          {/* Mobile nav */}
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
                <Menu className="h-5 w-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-0 bg-night p-0 [&>button]:text-white/60">
              <div className="flex items-center gap-2.5 px-4 py-4">
                <BrandMark className="h-7 w-7 text-white" />
                <SheetTitle className="font-display text-[15px] font-semibold text-white">
                  QR<span className="text-brand">Safe</span> Admin
                </SheetTitle>
              </div>
              {navList}
              {adminCard}
            </SheetContent>
          </Sheet>

          <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">
            {VIEW_TITLES[active]}
          </h2>
          <span className="ml-auto hidden items-center gap-2 sm:flex">
            <span className="text-[13px] font-medium text-ink">{admin.name}</span>
            <Badge variant="outline" className="border-brand/30 bg-mint text-[11px] text-brand-strong">
              {admin.roleLabel || admin.role}
            </Badge>
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-8 border-line text-ink-soft"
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
