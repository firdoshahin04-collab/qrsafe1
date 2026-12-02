'use client'

import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion'
import {
  ArrowRight,
  Banknote,
  Check,
  ChevronDown,
  Copy,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Megaphone,
  Menu,
  Minus,
  Package,
  Plus,
  QrCode,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { EASE_OUT } from '@/components/shared/reveal'
import ThemeToggle from './theme-toggle'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAppStore, cartLineKey, type CartLine } from '@/store/app-store'
import { apiGet, apiPost, clearSessionToken } from '@/lib/use-api'
import { BrandWordmark } from '@/components/shared/brand-mark'
import { scrollToId } from '@/components/shared/scroll-to'
import { ProductIcon } from '@/components/marketing/product-ecosystem'
import { cn } from '@/lib/utils'

const LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'products', label: 'Products' },
  { id: 'family-safety', label: 'Family Safety' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'support', label: 'Support' },
]

const inr = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`
/** 'childName' -> 'Child name' for human-friendly customization summaries. */
const prettyKey = (key: string) =>
  key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^\w/, (c) => c.toUpperCase())

interface OrderResponse {
  order: { ref: string; total: number }
}

interface ShippingState {
  name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pincode: string
}

const EMPTY_SHIPPING: ShippingState = {
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
}

type PaymentMethod = 'UPI_MANUAL' | 'COD'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [activeId, setActiveId] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [announcement, setAnnouncement] = useState<string | null>(null)
  const [bannerHidden, setBannerHidden] = useState(true)
  const reduce = useReducedMotion()
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)
  const setUser = useAppStore((s) => s.setUser)
  const user = useAppStore((s) => s.user)

  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 40))

  // Site-wide announcement banner (admin controlled via Settings).
  useEffect(() => {
    let alive = true
    apiGet<{ site: { announcement?: string; announcementEnabled?: boolean } }>(
      '/api/public/site',
    )
      .then((data) => {
        if (!alive) return
        const site = data?.site
        if (site?.announcementEnabled && site.announcement) {
          setAnnouncement(site.announcement)
          setBannerHidden(window.localStorage.getItem('qrsafe_banner_dismissed') === site.announcement)
        }
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const dismissBanner = () => {
    setBannerHidden(true)
    if (announcement) window.localStorage.setItem('qrsafe_banner_dismissed', announcement)
  }

  // Optional active-section highlighting.
  useEffect(() => {
    const targets = LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => el !== null,
    )
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiveId(visible[0].target.id)
      },
      { rootMargin: '-35% 0px -55% 0px' },
    )
    targets.forEach((t) => observer.observe(t))
    return () => observer.disconnect()
  }, [])

  const go = (id: string) => {
    setMobileOpen(false)
    scrollToId(id)
  }

  const logout = async () => {
    setMobileOpen(false)
    try {
      await apiPost('/api/auth/logout')
    } catch {
      // Session may already be gone; clear locally regardless.
    }
    clearSessionToken()
    setUser(null)
    toast.success('Signed out')
  }

  const avatarInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U'

  return (
    <header className="relative z-40 px-3 pt-3 sm:px-5">
      {/* NOTE: intentionally NOT fixed. Scrolling moves the whole header off
          screen with the page (owner request) so it never overlays body copy.
          All features stay reachable via the QuickLauncher orb + mobile bar. */}
      {announcement && !bannerHidden && (
        <div
          role="status"
          className="glass-strong mx-auto mb-2 flex w-full max-w-7xl items-center gap-2.5 rounded-xl px-3.5 py-2 text-white neon-teal"
        >
          <Megaphone className="size-4 shrink-0" aria-hidden="true" />
          <p
            className="min-w-0 flex-1 line-clamp-2 text-xs font-semibold sm:text-[13px]"
            title={announcement}
          >
            {announcement}
          </p>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss announcement"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <X className="size-4" />
          </button>
        </div>
      )}
      <motion.nav
        aria-label="Primary"
        initial={reduce ? false : { y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
        className={cn(
          'mx-auto flex w-full max-w-7xl items-center gap-2 rounded-2xl px-3 py-2 transition-[box-shadow,background-color,border-color,backdrop-filter] duration-300 sm:px-4',
          scrolled
            ? 'glass-strong rounded-2xl'
            : 'border border-transparent bg-transparent',
        )}
      >
        <button
          type="button"
          onClick={() => go('home')}
          className="rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-label="QRSafe home"
        >
          <BrandWordmark />
        </button>

        <div className="mx-auto hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                activeId === link.id
                  ? 'bg-accent text-accent-foreground'
                  : 'text-ink-soft hover:bg-accent/60 hover:text-ink',
              )}
            >
              {link.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <ThemeToggle />

          <CartMenu />

          {user ? (
            <>
              <Button
                onClick={() => openDashboard()}
                className="hidden h-11 rounded-xl bg-gradient-to-r from-brand to-cyan px-4 text-sm font-semibold text-[#04121a] shadow-[0_10px_24px_-10px_rgba(20,217,194,0.8)] transition-transform hover:-translate-y-0.5 sm:inline-flex"
              >
                <LayoutDashboard className="size-4" />
                Dashboard
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="dk flex size-10 items-center justify-center rounded-full bg-ink text-sm font-bold text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {avatarInitial}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="mkt-root w-60 rounded-2xl p-2">
                  <div className="border-b border-line px-3 pb-2.5 pt-1">
                    <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-ink-soft">{user.email}</p>
                  </div>
                  <div className="mt-1.5">
                    <MenuRow icon={LayoutDashboard} label="Dashboard" onClick={() => openDashboard()} />
                    <MenuRow icon={QrCode} label="QR identities" onClick={() => openDashboard('qrs')} />
                    <MenuRow icon={Package} label="My items" onClick={() => openDashboard('items')} />
                    <MenuRow icon={ShoppingBag} label="Orders" onClick={() => openDashboard('orders')} />
                    <DropdownMenuSeparator />
                    <MenuRow
                      icon={LogOut}
                      label="Sign out"
                      danger
                      onClick={() => void logout()}
                    />
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              {/* Mobile: signup must be visible WITHOUT opening the menu -
                  it is the #1 action a brand-new visitor needs to reach. */}
              <Button
                onClick={() => openAuth('register')}
                className="dk inline-flex h-11 rounded-lg bg-ink px-4 text-[13px] font-bold text-white transition-colors hover:bg-ink/90 sm:hidden"
              >
                <Sparkles className="size-3.5" />
                Sign up
              </Button>
              <Button
                variant="ghost"
                onClick={() => openAuth('signin')}
                className="hidden h-11 px-4 text-sm font-semibold text-brand-strong hover:bg-mint/70 hover:underline sm:inline-flex"
              >
                Sign in
              </Button>
              <Button
                onClick={() => openAuth('register')}
                className="dk hidden h-11 rounded-lg bg-ink px-5 text-sm font-semibold text-white transition-all duration-300 hover:bg-ink/90 hover:shadow-lg hover:shadow-brand/25 active:scale-[0.97] sm:inline-flex"
              >
                <Sparkles className="size-4" />
                Create free account
              </Button>
            </>
          )}

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-ink lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="mkt-root max-h-[100dvh] w-[86%] max-w-xs overflow-y-auto border-line p-0 thin-scroll"
            >
              <SheetHeader className="border-b border-line px-5 py-4 text-left">
                <SheetTitle asChild>
                  <div>
                    <BrandWordmark />
                  </div>
                </SheetTitle>
              </SheetHeader>
              {/* Auth-first: the signup CTA leads the sheet - it is the #1
                  action for brand-new visitors, ahead of navigation links. */}
              {!user && (
                <div className="flex flex-col gap-2 px-4">
                  <Button
                    className="dk h-12 w-full rounded-lg bg-ink text-[15px] font-semibold text-white transition-colors hover:bg-ink/90"
                    onClick={() => {
                      setMobileOpen(false)
                      openAuth('register')
                    }}
                  >
                    <Sparkles className="size-4" />
                    Create free account
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      openAuth('signin')
                    }}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold text-brand-strong transition-colors hover:bg-mint hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    Already have an account? Sign in
                  </button>
                </div>
              )}
              <div className="flex flex-col gap-1 px-3 py-4">
                {LINKS.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => go(link.id)}
                    className={cn(
                      'flex h-11 items-center justify-between rounded-xl px-4 text-left text-sm font-medium transition-colors',
                      activeId === link.id
                        ? 'bg-accent text-accent-foreground'
                        : 'text-ink hover:bg-secondary',
                    )}
                  >
                    {link.label}
                    <ArrowRight className="size-4 text-ink-soft" />
                  </button>
                ))}
              </div>
              {user && (
                <div className="mt-auto flex flex-col gap-2 border-t border-line px-4 py-4">
                  <Button
                    className="h-11 w-full bg-brand text-white hover:bg-brand-strong"
                    onClick={() => {
                      setMobileOpen(false)
                      openDashboard()
                    }}
                  >
                    <LayoutDashboard className="size-4" />
                    Open Dashboard
                  </Button>
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    <QuickPill icon={QrCode} label="QRs" onClick={() => { setMobileOpen(false); openDashboard('qrs') }} />
                    <QuickPill icon={Package} label="Items" onClick={() => { setMobileOpen(false); openDashboard('items') }} />
                    <QuickPill icon={ShoppingBag} label="Orders" onClick={() => { setMobileOpen(false); openDashboard('orders') }} />
                  </div>
                  <Button
                    variant="outline"
                    className="h-11 w-full text-danger-soft hover:bg-danger-soft/10"
                    onClick={() => void logout()}
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </motion.nav>
      {/* NOTE: the page-scroll progress bar lives ONCE as a fixed overlay
          (marketing-site ScrollProgress). A second bar hugging the nav edge
          rendered duplicate progress indicators - removed. */}
    </header>
  )
}

/** Compact icon row used inside dropdown menus. */
function MenuRow({
  icon: Icon,
  label,
  onClick,
  danger,
}: {
  icon: typeof QrCode
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <DropdownMenuItem
      onClick={onClick}
      className={cn(
        'cursor-pointer rounded-xl px-3 py-2.5 text-sm font-medium',
        danger ? 'text-danger-soft focus:text-danger-soft' : 'text-ink',
      )}
    >
      <Icon className={cn('size-4', danger ? 'text-danger-soft' : 'text-ink-soft')} />
      {label}
    </DropdownMenuItem>
  )
}

/** Touch-friendly quick-access tile in the mobile menu. */
function QuickPill({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof QrCode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border border-line bg-secondary/60 text-[11px] font-semibold text-ink transition-colors hover:border-brand/40 hover:bg-mint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Icon className="size-4 text-brand" />
      {label}
    </button>
  )
}

/** Cart indicator with product lines, quantity steppers and checkout entry. */
function CartMenu() {
  const cart = useAppStore((s) => s.cart)
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  // Cart is restored from localStorage on the client only; gating the badge
  // behind `mounted` keeps SSR markup identical and kills the hydration
  // mismatch flicker for visitors with saved carts.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    // rAF keeps this out of the synchronous-effect setState anti-pattern and
    // guarantees the first client render matches the SSR markup.
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])
  const count = cart.reduce((acc, l) => acc + l.qty, 0)

  const handleCheckout = () => {
    if (cart.length === 0) return
    if (!user) {
      toast.error('Sign in to complete your order')
      openAuth('signin')
      return
    }
    setCheckoutOpen(true)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-11 w-11 text-ink"
            aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
          >
            <ShoppingBag className="size-5" />
            <AnimatePresence>
              {mounted && count > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="mkt-root w-[22rem] max-w-[calc(100vw-2rem)] rounded-2xl p-4"
        >
          <p className="text-sm font-semibold text-ink">Your cart</p>
          {cart.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Your cart is empty. Add a QR identity from the Products section.
            </p>
          ) : (
            <>
              <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto thin-scroll">
                {cart.map((line) => (
                  <CartLineRow
                    key={cartLineKey(line)}
                    line={line}
                    expanded={expandedKey === cartLineKey(line)}
                    onToggle={() =>
                      setExpandedKey((k) =>
                        k === cartLineKey(line) ? null : cartLineKey(line),
                      )
                    }
                  />
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <span className="text-xs font-medium text-ink-soft">Total</span>
                <span className="font-display text-sm font-semibold text-ink">
                  {inr(cart.reduce((acc, l) => acc + l.price * l.qty, 0))}
                </span>
              </div>
              <Button
                className="mt-3 h-11 w-full rounded-xl bg-brand text-white hover:bg-brand-strong"
                onClick={handleCheckout}
              >
                Checkout
                <ArrowRight className="size-4" />
              </Button>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <CheckoutDialog open={checkoutOpen} onOpenChange={setCheckoutOpen} />
    </>
  )
}

function CartLineRow({
  line,
  expanded,
  onToggle,
}: {
  line: CartLine
  expanded: boolean
  onToggle: () => void
}) {
  const updateCartQty = useAppStore((s) => s.updateCartQty)
  const removeFromCart = useAppStore((s) => s.removeFromCart)
  const details =
    line.details && Object.keys(line.details).length > 0 ? line.details : null

  return (
    <li className="flex gap-2.5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-secondary">
        {line.image ? (
          <img src={line.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <ProductIcon name={line.icon ?? ''} className="size-5 text-brand-strong" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-xs font-semibold text-ink">{line.name}</p>
          <button
            type="button"
            aria-label={`Remove ${line.name} from cart`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-danger-soft hover:bg-danger-soft/10"
            onClick={() => removeFromCart(line.productId, line.details)}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-line px-1 py-0.5">
            <button
              type="button"
              aria-label={`Decrease quantity of ${line.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-ink-soft hover:bg-secondary disabled:opacity-40 disabled:hover:bg-transparent"
              disabled={line.qty <= 1}
              onClick={() => updateCartQty(line.productId, line.qty - 1, line.details)}
            >
              <Minus className="size-3.5" />
            </button>
            <span className="w-5 text-center text-xs font-semibold text-ink">
              {line.qty}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity of ${line.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-ink-soft hover:bg-secondary"
              onClick={() => updateCartQty(line.productId, line.qty + 1, line.details)}
            >
              <Plus className="size-3.5" />
            </button>
          </div>
          <span className="font-display text-xs font-bold text-ink">
            {inr(line.price * line.qty)}
          </span>
        </div>
        {details && (
          <>
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={expanded}
              className={cn(
                'mt-1.5 inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold text-brand-strong transition-colors hover:bg-mint/70',
              )}
            >
              <Sparkles className="size-2.5" />
              Customised
              <ChevronDown
                className={cn('size-3 transition-transform', expanded && 'rotate-180')}
              />
            </button>
            {expanded && (
              <dl className="mt-1.5 space-y-0.5 rounded-lg border border-line bg-secondary/60 px-2.5 py-2">
                {Object.entries(details).map(([k, v]) => (
                  <div key={k} className="flex gap-2 text-[10px] leading-relaxed">
                    <dt className="shrink-0 font-semibold uppercase tracking-wide text-ink-soft">
                      {prettyKey(k)}:
                    </dt>
                    <dd className="min-w-0 flex-1 text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </div>
    </li>
  )
}

function CheckoutDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const cart = useAppStore((s) => s.cart)
  const clearCart = useAppStore((s) => s.clearCart)
  const [step, setStep] = useState<1 | 2>(1)
  const [shipping, setShipping] = useState<ShippingState>(EMPTY_SHIPPING)
  const [payment, setPayment] = useState<PaymentMethod>('UPI_MANUAL')
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingState, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [success, setSuccess] = useState<OrderResponse['order'] | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const total = cart.reduce((acc, l) => acc + l.price * l.qty, 0)
  const itemCount = cart.reduce((acc, l) => acc + l.qty, 0)

  const set = (key: keyof ShippingState) => (value: string) => {
    setShipping((s) => ({ ...s, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof ShippingState, string>> = {}
    if (shipping.name.trim().length < 2) next.name = 'Full name is required'
    if (shipping.phone.replace(/\D/g, '').length < 10) next.phone = 'Enter a 10-digit phone number'
    if (shipping.line1.trim().length < 5) next.line1 = 'Street address is required'
    if (shipping.city.trim().length < 2) next.city = 'City is required'
    if (shipping.state.trim().length < 2) next.state = 'State is required'
    if (!/^\d{6}$/.test(shipping.pincode.trim())) next.pincode = 'Enter a 6-digit PIN code'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const goToPayment = () => {
    if (validate()) setStep(2)
  }

  const submit = async () => {
    setSubmitError(null)
    if (!validate()) {
      setStep(1)
      return
    }
    setSubmitting(true)
    try {
      const data = await apiPost<OrderResponse>('/api/orders', {
        items: cart.map((l) => ({
          productId: l.productId,
          name: l.name,
          qty: l.qty,
          price: l.price,
          ...(l.details && Object.keys(l.details).length > 0 ? { details: l.details } : {}),
        })),
        shipping: {
          name: shipping.name.trim(),
          phone: shipping.phone.trim(),
          line1: shipping.line1.trim(),
          ...(shipping.line2.trim() ? { line2: shipping.line2.trim() } : {}),
          city: shipping.city.trim(),
          state: shipping.state.trim(),
          pincode: shipping.pincode.trim(),
        },
        // Server enum is UPI_MANUAL | COD - never send the raw label.
        paymentMethod: payment,
      })
      setSuccess(data.order)
      clearCart()
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Could not place your order. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const copyRef = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref)
      toast.success('Order reference copied')
    } catch {
      toast.error('Could not copy the reference - please note it down.')
    }
  }

  const closeAndReset = (v: boolean) => {
    onOpenChange(v)
    if (!v) {
      timerRef.current = setTimeout(() => {
        setSuccess(null)
        setSubmitError(null)
        setShipping(EMPTY_SHIPPING)
        setPayment('UPI_MANUAL')
        setErrors({})
        setStep(1)
      }, 200)
    }
  }

  return (
    <Dialog open={open} onOpenChange={closeAndReset}>
      <DialogContent className="mkt-root max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-2xl">
        {success ? (
          <div className="py-4 text-center">
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-good/15 text-good"
            >
              <Check className="size-8" strokeWidth={2.5} />
            </motion.div>
            <DialogHeader className="mt-4 items-center">
              <DialogTitle className="font-display text-xl text-ink">
                Order confirmed
              </DialogTitle>
              <DialogDescription className="text-sm text-ink-soft">
                Total{' '}
                <span className="font-semibold text-ink">{inr(success.total)}</span>.
                {payment === 'UPI_MANUAL'
                  ? ' Complete the UPI transfer using the instructions we just emailed you.'
                  : ' Pay in cash when your package arrives.'}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="rounded-xl border border-line bg-secondary/60 px-4 py-2 font-mono text-base font-bold tracking-wide text-ink">
                {success.ref}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 shrink-0"
                aria-label={`Copy order reference ${success.ref}`}
                onClick={() => void copyRef(success.ref)}
              >
                <Copy className="size-4" />
              </Button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-ink-soft">
              Track this order anytime with{' '}
              <span className="font-semibold text-ink">Track order</span> in the
              footer below - just paste the reference above.
            </p>

            <Button
              className="mt-5 h-11 w-full rounded-xl bg-brand text-white hover:bg-brand-strong"
              onClick={() => closeAndReset(false)}
            >
              Done
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-lg text-ink">Checkout</DialogTitle>
              <DialogDescription className="text-sm text-ink-soft">
                {itemCount} {itemCount === 1 ? 'item' : 'items'} - {inr(total)} total
              </DialogDescription>
            </DialogHeader>

            {cart.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-soft">
                Your cart is empty.
              </p>
            ) : (
              <div className="grid gap-5 md:grid-cols-[1.15fr_1fr]">
                {/* Left: step content */}
                <div className="min-w-0">
                  {/* Stepper */}
                  <div className="flex items-center gap-2" aria-label={`Checkout step ${step} of 2`}>
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full text-xs font-bold transition-colors',
                        step === 2 ? 'bg-good text-white' : 'bg-brand text-white',
                      )}
                    >
                      {step === 2 ? <Check className="size-3.5" /> : 1}
                    </span>
                    <span
                      className={cn(
                        'text-xs font-semibold',
                        step === 1 ? 'text-ink' : 'text-ink-soft',
                      )}
                    >
                      Delivery address
                    </span>
                    <span className="mx-1 h-px w-8 bg-line sm:w-10" aria-hidden="true" />
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full text-xs font-bold transition-colors',
                        step === 2 ? 'bg-brand text-white' : 'bg-secondary text-ink-soft',
                      )}
                    >
                      2
                    </span>
                    <span
                      className={cn(
                        'text-xs font-semibold',
                        step === 2 ? 'text-ink' : 'text-ink-soft',
                      )}
                    >
                      Payment
                    </span>
                  </div>

                  {step === 1 && (
                    <div className="mt-4 space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="co-name" className="text-xs font-medium text-ink">
                            Full name
                          </Label>
                          <Input
                            id="co-name"
                            className="h-11"
                            value={shipping.name}
                            onChange={(e) => set('name')(e.target.value)}
                            autoComplete="name"
                          />
                          {errors.name && <FieldError message={errors.name} />}
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="co-phone" className="text-xs font-medium text-ink">
                            Phone
                          </Label>
                          <Input
                            id="co-phone"
                            className="h-11"
                            inputMode="tel"
                            placeholder="10-digit mobile"
                            value={shipping.phone}
                            onChange={(e) => set('phone')(e.target.value)}
                            autoComplete="tel"
                          />
                          {errors.phone && <FieldError message={errors.phone} />}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="co-line1" className="text-xs font-medium text-ink">
                          Address
                        </Label>
                        <Input
                          id="co-line1"
                          className="h-11"
                          placeholder="Flat, street, area"
                          value={shipping.line1}
                          onChange={(e) => set('line1')(e.target.value)}
                          autoComplete="street-address"
                        />
                        {errors.line1 && <FieldError message={errors.line1} />}
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="co-line2" className="text-xs font-medium text-ink">
                          Landmark{' '}
                          <span className="font-normal text-ink-soft">(optional)</span>
                        </Label>
                        <Input
                          id="co-line2"
                          className="h-11"
                          placeholder="Near, opposite, landmark"
                          value={shipping.line2}
                          onChange={(e) => set('line2')(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-2 space-y-1.5">
                          <Label htmlFor="co-city" className="text-xs font-medium text-ink">
                            City
                          </Label>
                          <Input
                            id="co-city"
                            className="h-11"
                            value={shipping.city}
                            onChange={(e) => set('city')(e.target.value)}
                          />
                          {errors.city && <FieldError message={errors.city} />}
                        </div>
                        <div className="col-span-1 space-y-1.5">
                          <Label htmlFor="co-pin" className="text-xs font-medium text-ink">
                            PIN
                          </Label>
                          <Input
                            id="co-pin"
                            className="h-11"
                            inputMode="numeric"
                            maxLength={6}
                            value={shipping.pincode}
                            onChange={(e) => set('pincode')(e.target.value)}
                          />
                          {errors.pincode && <FieldError message={errors.pincode} />}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="co-state" className="text-xs font-medium text-ink">
                          State
                        </Label>
                        <Input
                          id="co-state"
                          className="h-11"
                          value={shipping.state}
                          onChange={(e) => set('state')(e.target.value)}
                        />
                        {errors.state && <FieldError message={errors.state} />}
                      </div>

                      <Button
                        className="h-11 w-full rounded-xl bg-brand text-white hover:bg-brand-strong"
                        onClick={goToPayment}
                      >
                        Continue to payment
                        <ArrowRight className="size-4" />
                      </Button>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="mt-4 space-y-4">
                      <fieldset className="space-y-2">
                        <legend className="text-xs font-medium text-ink">Payment method</legend>
                        <RadioGroup
                          value={payment}
                          onValueChange={(v) => setPayment(v as PaymentMethod)}
                          className="grid grid-cols-1 gap-2"
                        >
                          <Label
                            htmlFor="pay-UPI_MANUAL"
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 transition-colors',
                              payment === 'UPI_MANUAL'
                                ? 'border-brand bg-mint/60'
                                : 'border-line bg-white hover:border-brand/40',
                            )}
                          >
                            <RadioGroupItem
                              id="pay-UPI_MANUAL"
                              value="UPI_MANUAL"
                              className="mt-0.5"
                            />
                            <Smartphone className="mt-0.5 size-4 shrink-0 text-brand-strong" />
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-ink">UPI</span>
                              <span className="block text-[11px] leading-relaxed text-ink-soft">
                                Pay via any UPI app. Our order desk confirms manually within
                                minutes.
                              </span>
                            </span>
                          </Label>
                          <Label
                            htmlFor="pay-COD"
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 transition-colors',
                              payment === 'COD'
                                ? 'border-brand bg-mint/60'
                                : 'border-line bg-white hover:border-brand/40',
                            )}
                          >
                            <RadioGroupItem id="pay-COD" value="COD" className="mt-0.5" />
                            <Banknote className="mt-0.5 size-4 shrink-0 text-brand-strong" />
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-ink">
                                Cash on delivery
                              </span>
                              <span className="block text-[11px] leading-relaxed text-ink-soft">
                                Pay cash on delivery when your package arrives.
                              </span>
                            </span>
                          </Label>
                        </RadioGroup>
                      </fieldset>

                      {submitError && (
                        <p
                          role="alert"
                          className="rounded-xl border border-danger-soft/40 bg-danger-soft/10 px-3 py-2 text-xs font-medium text-danger-soft"
                        >
                          {submitError}
                        </p>
                      )}

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Button
                          variant="outline"
                          className="h-11 flex-1 rounded-xl"
                          onClick={() => setStep(1)}
                          disabled={submitting}
                        >
                          <ArrowRight className="size-4 rotate-180" />
                          Back
                        </Button>
                        <Button
                          className="h-11 flex-[2] rounded-xl bg-brand text-white hover:bg-brand-strong"
                          onClick={() => void submit()}
                          disabled={submitting}
                        >
                          {submitting ? (
                            <>
                              <LoaderCircle className="size-4 animate-spin" />
                              Placing order...
                            </>
                          ) : (
                            <>Place order - {inr(total)}</>
                          )}
                        </Button>
                      </div>
                      <p className="text-center text-[11px] text-ink-soft">
                        Payments are confirmed manually by our order desk. No card details
                        are stored.
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: order summary */}
                <aside className="min-w-0 rounded-2xl border border-line bg-secondary/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                    Order summary
                  </p>
                  <ul className="mt-3 max-h-52 space-y-3 overflow-y-auto thin-scroll">
                    {cart.map((line) => (
                      <li key={cartLineKey(line)} className="flex gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white">
                          {line.image ? (
                            <img src={line.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <ProductIcon
                              name={line.icon ?? ''}
                              className="size-4 text-brand-strong"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-ink">
                              {line.name}
                            </p>
                            <span className="shrink-0 font-display text-xs font-bold text-ink">
                              {inr(line.price * line.qty)}
                            </span>
                          </div>
                          <p className="text-[10px] text-ink-soft">Qty {line.qty}</p>
                          {line.details && Object.keys(line.details).length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {Object.entries(line.details).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="max-w-full truncate rounded-full bg-mint px-1.5 py-0.5 text-[9px] font-medium text-brand-strong"
                                >
                                  {prettyKey(k)}: {v}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 space-y-1.5 border-t border-line pt-3">
                    <div className="flex items-center justify-between text-xs text-ink-soft">
                      <span>Items ({itemCount})</span>
                      <span>{inr(total)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-ink-soft">
                      <span>Delivery</span>
                      <span>Confirmed by our order desk</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-2">
                      <span className="text-xs font-semibold text-ink">Total</span>
                      <span className="font-display text-sm font-bold text-ink">
                        {inr(total)}
                      </span>
                    </div>
                  </div>
                </aside>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-[11px] font-medium text-danger-soft">
      {message}
    </p>
  )
}
