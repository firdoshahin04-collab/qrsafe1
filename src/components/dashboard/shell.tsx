'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/store/app-store'
import { apiPost, apiPatch, useApi, clearSessionToken } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  ArchiveRestore,
  BarChart3,
  Bell,
  EyeOff,
  FolderOpen,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  type LucideIcon,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Siren,
  Users,
} from 'lucide-react'
import type { ActiveView, NavSection } from './types'
import { timeAgo } from './ui'
import { scrollToId } from '@/components/shared/scroll-to'
import { PageTransition, ScrollProgress, FloatingOrbs } from '@/components/shared/app-fx'
import { AutoFx } from '@/components/shared/auto-fx'
import ThemeToggle from '@/components/marketing/theme-toggle'
import { Toaster } from '@/components/ui/sonner'

/** One-tap sections shown as a sticky pill rail under the top bar on mobile
 *  (so the sidebar sheet is never required for the common destinations). */
const QUICK_PILLS: Array<{ id: ActiveView; label: string }> = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'qrs', label: 'QR codes' },
  { id: 'items', label: 'Items' },
  { id: 'family', label: 'Family' },
  { id: 'lost-found', label: 'Lost & found' },
  { id: 'orders', label: 'Orders' },
  { id: 'messages', label: 'Messages' },
  { id: 'settings', label: 'Settings' },
]

const SECTIONS: Array<NavSection & { icon: LucideIcon }> = [
  { title: 'Overview', icon: LayoutDashboard, entries: [{ id: 'dashboard', label: 'Dashboard' }] },
  {
    title: 'Identity',
    icon: QrCode,
    entries: [
      { id: 'qrs', label: 'QR identities' },
      { id: 'items', label: 'Items' },
      { id: 'collections', label: 'Collections' },
    ],
  },
  {
    title: 'People',
    icon: Users,
    entries: [
      { id: 'family', label: 'Family' },
      { id: 'emergency', label: 'Emergency profiles' },
    ],
  },
  {
    title: 'Activity',
    icon: ScanLine,
    entries: [
      { id: 'scans', label: 'Scan log' },
      { id: 'lost-found', label: 'Lost & found' },
      { id: 'recovery', label: 'Recovery cases' },
      { id: 'messages', label: 'Messages' },
    ],
  },
  {
    title: 'Control',
    icon: ShieldCheck,
    entries: [
      { id: 'privacy', label: 'Privacy' },
      { id: 'security', label: 'Security' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'settings', label: 'Settings' },
    ],
  },
  {
    title: 'Account',
    icon: ShoppingBag,
    entries: [
      { id: 'orders', label: 'Orders' },
      { id: 'support', label: 'Support' },
      { id: 'insights', label: 'Insights' },
    ],
  },
]

const SECTION_ICON: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  qrs: QrCode,
  items: Package,
  collections: FolderOpen,
  family: Users,
  emergency: Siren,
  scans: ScanLine,
  'lost-found': ArchiveRestore,
  recovery: ArchiveRestore,
  messages: MessageSquare,
  privacy: EyeOff,
  security: ShieldCheck,
  notifications: Bell,
  settings: Settings,
  orders: ShoppingBag,
  support: LifeBuoy,
  insights: BarChart3,
}

interface NotificationsPayload {
  notifications: Array<{
    id: string
    type: string
    title: string
    body: string
    link: string | null
    read: boolean
    createdAt: string
  }>
  unread: number
}

/** Event used by sub-views to tell the shell the notification badge changed. */
export const NOTIFY_EVENT = 'qrsafe:notify'

export function notifyChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(NOTIFY_EVENT))
}

function NavList({
  active,
  onNavigate,
  collapsed,
}: {
  active: ActiveView
  onNavigate: (v: ActiveView) => void
  collapsed: boolean
}) {
  return (
    <nav aria-label="Dashboard sections" className="flex-1 space-y-5 overflow-y-auto px-3 py-4 thin-scroll">
      {SECTIONS.map((section) => (
        <div key={section.title}>
          {!collapsed ? (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/80">
              {section.title}
            </p>
          ) : (
            <Separator className="mb-2 mx-3 w-auto" />
          )}
          <ul className="space-y-0.5">
            {section.entries.map((entry) => {
              const Icon = SECTION_ICON[entry.id] ?? section.icon
              const isActive = active === entry.id
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(entry.id)}
                    aria-current={isActive ? 'page' : undefined}
                    title={collapsed ? entry.label : undefined}
                    className={cn(
                      'group relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-all duration-300 hover:translate-x-1',
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-accent text-accent-foreground shadow-[0_10px_28px_-14px_rgba(20,217,194,0.65)]'
                        : 'text-ink-soft hover:bg-muted hover:text-ink',
                    )}
                  >
                    {isActive ? (
                      <span
                        aria-hidden
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-brand"
                      />
                    ) : null}
                    <Icon className="size-[18px] shrink-0" aria-hidden />
                    {!collapsed ? <span className="truncate">{entry.label}</span> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function DashboardShell({
  active,
  onNavigate,
  onSearch,
  children,
}: {
  active: ActiveView
  onNavigate: (v: ActiveView) => void
  onSearch: (q: string) => void
  children: React.ReactNode
}) {
  const user = useAppStore((s) => s.user)
  const setUser = useAppStore((s) => s.setUser)
  const navigate = useAppStore((s) => s.navigate)
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return localStorage.getItem('qrsafe_sidebar') === 'collapsed'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  const notifications = useApi<NotificationsPayload>('/api/notifications')

  useEffect(() => {
    const handler = () => notifications.refresh()
    window.addEventListener(NOTIFY_EVENT, handler)
    return () => window.removeEventListener(NOTIFY_EVENT, handler)
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('qrsafe_sidebar', !c ? 'collapsed' : 'open')
      } catch {}
      return !c
    })
  }

  const submitSearch = () => {
    onSearch(query.trim())
    setMobileOpen(false)
  }

  const logout = useCallback(async () => {
    setLoggingOut(true)
    try {
      await apiPost('/api/auth/logout')
    } catch {
      // Session may already be gone; clear locally regardless.
    }
    clearSessionToken()
    setUser(null)
    navigate('home')
    toast.success('Signed out')
  }, [setUser, navigate])

  const backToSite = () => {
    setMobileOpen(false)
    navigate('home')
  }

  const shopProducts = () => {
    setMobileOpen(false)
    navigate('home')
    // Let the marketing view mount, then glide to the product shelf.
    window.setTimeout(() => scrollToId('products'), 160)
  }

  const markAllRead = async () => {
    try {
      await apiPatch('/api/notifications', { all: true })
      // notifyChanged() ALSO triggers notifications.refresh() through its
      // listener - calling both fetched the same list twice per click.
      notifyChanged()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not mark notifications read')
    }
  }

  const unread = notifications.data?.unread ?? 0
  const recent = useMemo(() => (notifications.data?.notifications ?? []).slice(0, 6), [notifications.data])
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U'

  const sidebarBrand = (
    <div className={cn('flex h-16 items-center gap-2.5 px-5', collapsed && 'justify-center px-0')}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
        <QrCode className="size-5" aria-hidden />
      </span>
      {!collapsed ? (
        <span className="font-display text-lg font-semibold tracking-tight text-ink">
          QR<span className="text-brand">Safe</span>
        </span>
      ) : null}
    </div>
  )

  return (
    <div className="flex min-h-screen bg-transparent">
      {/* The marketing shell's sonner toaster is unmounted in app views —
          mount one here so dashboard feedback is never silently swallowed. */}
      <Toaster position="bottom-right" closeButton />
      <ScrollProgress />
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-line bg-card/85 backdrop-blur-xl transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <FloatingOrbs count={5} className="opacity-60" />
        {sidebarBrand}
        <NavList active={active} onNavigate={onNavigate} collapsed={collapsed} />
        <div className="border-t border-line p-3">
          <Button
            variant="ghost"
            onClick={shopProducts}
            aria-label="Browse QR products on the main site"
            className="h-11 w-full justify-center gap-2 text-ink-soft"
          >
            <ShoppingBag className="size-4" aria-hidden />
            {!collapsed ? <span className="text-sm">Shop QR products</span> : null}
          </Button>
          <Button
            variant="ghost"
            onClick={backToSite}
            className="h-11 w-full justify-center gap-2 text-ink-soft"
          >
            <Home className="size-4" aria-hidden />
            {!collapsed ? <span className="text-sm">Back to site</span> : null}
          </Button>
          <Button
            variant="ghost"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-11 w-full justify-center gap-2 text-ink-soft"
          >
            {collapsed ? <PanelLeftOpen className="size-4" aria-hidden /> : <PanelLeftClose className="size-4" aria-hidden />}
            {!collapsed ? <span className="text-sm">Collapse</span> : null}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-line bg-background/85 px-4 backdrop-blur sm:gap-3 lg:px-8">
          {/* Mobile nav sheet */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11 lg:hidden" aria-label="Open navigation menu">
                <LayoutDashboard className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
              <div className="flex h-full flex-col">
                {sidebarBrand}
                <NavList
                  active={active}
                  onNavigate={(v) => {
                    onNavigate(v)
                    setMobileOpen(false)
                  }}
                  collapsed={false}
                />
                <div className="space-y-1 border-t border-line px-3 py-3">
                  <Button
                    variant="ghost"
                    onClick={shopProducts}
                    className="h-11 w-full justify-start gap-2 text-sm text-ink-soft"
                  >
                    <ShoppingBag className="size-4" aria-hidden /> Shop QR products
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={backToSite}
                    className="h-11 w-full justify-start gap-2 text-sm text-ink-soft"
                  >
                    <Home className="size-4" aria-hidden /> Back to site
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Search */}
          <div className="relative min-w-0 flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitSearch()
              }}
              placeholder="Search identities, items, cases..."
              aria-label="Search the dashboard"
              className="liquid-chip h-11 rounded-full pl-9"
            />
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="ghost"
              onClick={() => navigate('home')}
              className="hidden h-11 gap-2 text-ink-soft md:inline-flex"
            >
              Back to site
            </Button>

            {/* Same light/night theme switch as the marketing navbar - the
                whole product (site + dashboard + admin + scan) shares one
                theme, switchable from anywhere. */}
            <div className="mr-0.5 hidden sm:block">
              <ThemeToggle />
            </div>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-11 w-11" aria-label={`Notifications, ${unread} unread`}>
                  <Bell className="size-5" aria-hidden />
                  {unread > 0 ? (
                    <Badge className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </Badge>
                  ) : null}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 rounded-xl p-0">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto thin-scroll">
                  {recent.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-ink-soft">No notifications yet.</p>
                  ) : (
                    recent.map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        className="flex cursor-pointer flex-col items-start gap-0.5 rounded-none px-3 py-2.5"
                        onClick={() => {
                          if (!n.read) {
                            apiPatch('/api/notifications', { id: n.id })
                              .catch(() => undefined)
                              .finally(() => {
                                notifications.refresh()
                                notifyChanged()
                              })
                          }
                          onNavigate('notifications')
                        }}
                      >
                        <span className="flex w-full items-center gap-2">
                          {!n.read ? <span className="size-2 shrink-0 rounded-full bg-brand" aria-hidden /> : null}
                          <span className={cn('truncate text-sm', n.read ? 'font-normal' : 'font-semibold')}>{n.title}</span>
                          <span className="ml-auto shrink-0 text-[11px] text-ink-soft">{timeAgo(n.createdAt)}</span>
                        </span>
                        <span className="line-clamp-2 text-xs text-ink-soft">{n.body}</span>
                      </DropdownMenuItem>
                    ))
                  )}
                </div>
                <div className="border-t border-line px-3 py-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('notifications')}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    View all notifications
                  </button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="liquid-chip flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition-colors"
                  aria-label="Account menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
                    {initial}
                  </span>
                  <span className="hidden max-w-[120px] flex-col items-start leading-tight sm:flex">
                    <span className="truncate text-xs font-semibold text-ink">{user?.name}</span>
                    <span className="truncate text-[11px] text-ink-soft">{user?.email}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold">{user?.name}</p>
                  <p className="text-xs font-normal text-ink-soft">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onNavigate('settings')}>
                  <Settings className="size-4" aria-hidden /> Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onNavigate('support')}>
                  <LifeBuoy className="size-4" aria-hidden /> Support
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('home')}>Back to site</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" disabled={loggingOut} onClick={logout}>
                  <LogOut className="size-4" aria-hidden /> {loggingOut ? 'Signing out...' : 'Log out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Mobile quick-access pill rail: the common sections, no sheet needed. */}
        <div
          role="navigation"
          aria-label="Quick sections"
          className="sticky top-16 z-30 flex gap-1.5 overflow-x-auto border-b border-line bg-background/90 px-3 py-2 backdrop-blur thin-scroll lg:hidden"
        >
          {QUICK_PILLS.map((pill) => {
            const Icon = SECTION_ICON[pill.id] ?? LayoutDashboard
            const isActive = active === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onNavigate(pill.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors',
                  isActive
                    ? 'border-brand bg-brand text-white shadow-[0_8px_20px_-8px_rgba(18,184,166,0.6)]'
                    : 'liquid-chip text-ink-soft hover:text-ink',
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {pill.label}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <main className="relative flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <AutoFx />
          <div className="relative mx-auto w-full max-w-6xl">
            <PageTransition viewKey={active}>{children}</PageTransition>
          </div>
        </main>
      </div>
    </div>
  )
}
