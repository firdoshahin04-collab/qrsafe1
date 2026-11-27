'use client'

import { create } from 'zustand'

export type View = 'home' | 'auth' | 'dashboard' | 'admin' | 'scan'

export interface SessionUser {
  id: string
  email: string
  name: string
  phone?: string | null
  language: string
}

export interface CartLine {
  productId: string
  name: string
  price: number
  qty: number
  icon?: string
  image?: string
  details?: Record<string, string>
}

/**
 * Stable identity for a cart line: one product can appear multiple times
 * when it carries different customisation payloads.
 */
export function cartLineKey(line: Pick<CartLine, 'productId' | 'details'>): string {
  return `${line.productId}::${JSON.stringify(line.details ?? null)}`
}

function matchesLine(l: CartLine, productId: string, details?: Record<string, string>): boolean {
  return l.productId === productId && JSON.stringify(l.details ?? null) === JSON.stringify(details ?? null)
}

interface AppState {
  view: View
  scanToken: string | null
  scanReturnView: View
  user: SessionUser | null
  authReady: boolean
  cart: CartLine[]
  /** Which tab the auth panel should open on (driven by the button that opened it). */
  authMode: 'signin' | 'register'
  /** Dashboard section to open on next dashboard mount (deep-link from navbar). */
  pendingDashboardView: string | null
  navigate: (v: View) => void
  openAuth: (mode?: 'signin' | 'register') => void
  openDashboard: (view?: string) => void
  consumePendingDashboardView: () => string | null
  openScan: (token: string, from?: View) => void
  exitScan: () => void
  setUser: (u: SessionUser | null) => void
  setAuthReady: (ready: boolean) => void
  addToCart: (line: CartLine) => void
  updateCartQty: (productId: string, qty: number, details?: Record<string, string>) => void
  removeFromCart: (productId: string, details?: Record<string, string>) => void
  clearCart: () => void
}

function readCart(): CartLine[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem('qrsafe_cart') || '[]')
  } catch {
    return []
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  view: 'home',
  scanToken: null,
  scanReturnView: 'home',
  user: null,
  authReady: false,
  authMode: 'signin',
  pendingDashboardView: null,
  cart: readCart(),

  navigate: (v) => set({ view: v }),
  openAuth: (mode) => set({ view: 'auth', authMode: mode ?? 'signin' }),
  openDashboard: (view) => set({ view: 'dashboard', pendingDashboardView: view ?? null }),
  consumePendingDashboardView: () => {
    const v = get().pendingDashboardView
    if (v !== null) set({ pendingDashboardView: null })
    return v
  },
  openScan: (token, from) => set({ view: 'scan', scanToken: token, scanReturnView: from ?? get().view }),
  exitScan: () => set({ view: get().scanReturnView || 'home', scanToken: null }),
  setUser: (u) => set({ user: u }),
  setAuthReady: (ready) => set({ authReady: ready }),

  addToCart: (line) => {
    // Merge quantities only when the product AND its customisation match.
    const existing = get().cart.find((l) => matchesLine(l, line.productId, line.details))
    const cart = existing
      ? get().cart.map((l) =>
          l === existing ? { ...l, qty: l.qty + line.qty } : l,
        )
      : [...get().cart, line]
    set({ cart })
    try {
      localStorage.setItem('qrsafe_cart', JSON.stringify(cart))
    } catch {}
  },
  updateCartQty: (productId, qty, details) => {
    const cart = get().cart
      .map((l) => (matchesLine(l, productId, details) ? { ...l, qty: Math.max(1, qty) } : l))
    set({ cart })
    try {
      localStorage.setItem('qrsafe_cart', JSON.stringify(cart))
    } catch {}
  },
  removeFromCart: (productId, details) => {
    const cart = get().cart.filter((l) => !matchesLine(l, productId, details))
    set({ cart })
    try {
      localStorage.setItem('qrsafe_cart', JSON.stringify(cart))
    } catch {}
  },
  clearCart: () => {
    set({ cart: [] })
    try {
      localStorage.setItem('qrsafe_cart', '[]')
    } catch {}
  },
}))
