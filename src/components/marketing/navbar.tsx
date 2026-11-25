'use client'

import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'framer-motion'
import {
  ArrowRight,
  Banknote,
  LoaderCircle,
  Menu,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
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
import { useAppStore } from '@/store/app-store'
import { apiPost } from '@/lib/use-api'
import { BrandWordmark } from '@/components/shared/brand-mark'
import { scrollToId } from '@/components/shared/scroll-to'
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

interface OrderResponse {
  order: { ref: string; total: number }
}

interface ShippingState {
  name: string
  phone: string
  line1: string
  city: string
  state: string
  pincode: string
}

const EMPTY_SHIPPING: ShippingState = {
  name: '',
  phone: '',
  line1: '',
  city: '',
  state: '',
  pincode: '',
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [activeId, setActiveId] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useAppStore((s) => s.navigate)
  const user = useAppStore((s) => s.user)

  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 40))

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

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
      <nav
        aria-label="Primary"
        className={cn(
          'mx-auto flex w-full max-w-7xl items-center gap-2 rounded-2xl px-3 py-2 transition-all duration-300 sm:px-4',
          scrolled
            ? 'surface-glass shadow-[0_14px_36px_-14px_rgba(16,27,43,0.28)]'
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
          <CartMenu />

          <Button
            variant="ghost"
            onClick={() => navigate(user ? 'dashboard' : 'auth')}
            className="hidden h-11 px-4 text-sm font-medium text-ink hover:bg-accent sm:inline-flex"
          >
            {user ? 'Dashboard' : 'Sign in'}
          </Button>
          <Button
            onClick={() => navigate(user ? 'dashboard' : 'auth')}
            className="hidden h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(18,184,166,0.8)] hover:bg-brand-strong sm:inline-flex"
          >
            Get Your QR Identity
            <ArrowRight className="size-4" />
          </Button>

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
            <SheetContent side="right" className="w-[86%] max-w-xs border-line p-0">
              <SheetHeader className="border-b border-line px-5 py-4 text-left">
                <SheetTitle asChild>
                  <div>
                    <BrandWordmark />
                  </div>
                </SheetTitle>
              </SheetHeader>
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
              <div className="mt-auto flex flex-col gap-2 border-t border-line px-4 py-4">
                <Button
                  variant="outline"
                  className="h-11 w-full"
                  onClick={() => {
                    setMobileOpen(false)
                    navigate(user ? 'dashboard' : 'auth')
                  }}
                >
                  {user ? 'Dashboard' : 'Sign in'}
                </Button>
                <Button
                  className="h-11 w-full bg-brand text-white hover:bg-brand-strong"
                  onClick={() => {
                    setMobileOpen(false)
                    navigate(user ? 'dashboard' : 'auth')
                  }}
                >
                  Get Your QR Identity
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  )
}

/** Cart indicator with lines, quantity steppers and checkout entry. */
function CartMenu() {
  const cart = useAppStore((s) => s.cart)
  const user = useAppStore((s) => s.user)
  const navigate = useAppStore((s) => s.navigate)
  const updateCartQty = useAppStore((s) => s.updateCartQty)
  const removeFromCart = useAppStore((s) => s.removeFromCart)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const count = cart.reduce((acc, l) => acc + l.qty, 0)

  const handleCheckout = () => {
    if (cart.length === 0) return
    if (!user) {
      toast.error('Sign in to complete your order')
      navigate('auth')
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
              {count > 0 && (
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
        <DropdownMenuContent align="end" className="w-80 rounded-2xl p-4">
          <p className="text-sm font-semibold text-ink">Your cart</p>
          {cart.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Your cart is empty. Add a QR identity from the Products section.
            </p>
          ) : (
            <>
              <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto thin-scroll">
                {cart.map((line) => (
                  <li key={line.productId} className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-ink">{line.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {inr(line.price)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border border-line px-1 py-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${line.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-soft hover:bg-secondary"
                        onClick={() => updateCartQty(line.productId, line.qty - 1)}
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold text-ink">
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${line.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-soft hover:bg-secondary"
                        onClick={() => updateCartQty(line.productId, line.qty + 1)}
                      >
                        <Plus className="size-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${line.name} from cart`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-danger-soft hover:bg-danger-soft/10"
                      onClick={() => removeFromCart(line.productId)}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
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

function CheckoutDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const cart = useAppStore((s) => s.cart)
  const clearCart = useAppStore((s) => s.clearCart)
  const [shipping, setShipping] = useState<ShippingState>(EMPTY_SHIPPING)
  const [payment, setPayment] = useState<'UPI' | 'COD'>('UPI')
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

  const submit = async () => {
    setSubmitError(null)
    if (!validate()) return
    setSubmitting(true)
    try {
      const data = await apiPost<OrderResponse>('/api/orders', {
        items: cart.map((l) => ({ productId: l.productId, name: l.name, qty: l.qty, price: l.price })),
        shipping: {
          name: shipping.name.trim(),
          phone: shipping.phone.trim(),
          line1: shipping.line1.trim(),
          city: shipping.city.trim(),
          state: shipping.state.trim(),
          pincode: shipping.pincode.trim(),
        },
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

  const closeAndReset = (v: boolean) => {
    onOpenChange(v)
    if (!v) {
      timerRef.current = setTimeout(() => {
        setSuccess(null)
        setSubmitError(null)
        setShipping(EMPTY_SHIPPING)
        setPayment('UPI')
        setErrors({})
      }, 200)
    }
  }

  return (
    <Dialog open={open} onOpenChange={closeAndReset}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-lg">
        {success ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint text-brand-strong">
              <ShoppingBag className="size-6" />
            </div>
            <DialogHeader className="mt-4 items-center">
              <DialogTitle className="font-display text-xl text-ink">
                Order confirmed
              </DialogTitle>
              <DialogDescription className="text-sm text-ink-soft">
                Reference{' '}
                <span className="font-semibold text-ink">{success.ref}</span> - total{' '}
                <span className="font-semibold text-ink">{inr(success.total)}</span>.
                {payment === 'UPI'
                  ? ' Complete the UPI transfer using the instructions we just emailed you.'
                  : ' Pay in cash when your package arrives.'}
              </DialogDescription>
            </DialogHeader>
            <Button
              className="mt-6 h-11 w-full rounded-xl bg-brand text-white hover:bg-brand-strong"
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
                {cart.length} {cart.length === 1 ? 'item' : 'items'} - {inr(total)} total
              </DialogDescription>
            </DialogHeader>

            {cart.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-soft">
                Your cart is empty.
              </p>
            ) : (
              <div className="space-y-4">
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

                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-ink">Payment method</legend>
                  <RadioGroup
                    value={payment}
                    onValueChange={(v) => setPayment(v as 'UPI' | 'COD')}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  >
                    {(
                      [
                        { key: 'UPI', label: 'UPI', hint: 'Manual confirmation', icon: Smartphone },
                        { key: 'COD', label: 'Cash on Delivery', hint: 'Pay at doorstep', icon: Banknote },
                      ] as const
                    ).map((opt) => (
                      <Label
                        key={opt.key}
                        htmlFor={`pay-${opt.key}`}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 transition-colors',
                          payment === opt.key
                            ? 'border-brand bg-mint/60'
                            : 'border-line bg-white hover:border-brand/40',
                        )}
                      >
                        <RadioGroupItem id={`pay-${opt.key}`} value={opt.key} />
                        <opt.icon className="size-4 text-ink-soft" />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-ink">{opt.label}</span>
                          <span className="block text-[11px] text-ink-soft">{opt.hint}</span>
                        </span>
                      </Label>
                    ))}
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

                <Button
                  className="h-11 w-full rounded-xl bg-brand text-white hover:bg-brand-strong"
                  onClick={submit}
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
                <p className="text-center text-[11px] text-ink-soft">
                  Payments are confirmed manually by our order desk. No card details are stored.
                </p>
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
