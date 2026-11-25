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
}

interface AppState {
  view: View
  scanToken: string | null
  scanReturnView: View
  user: SessionUser | null
  authReady: boolean
  cart: CartLine[]
  navigate: (v: View) => void
  openScan: (token: string, from?: View) => void
  exitScan: () => void
  setUser: (u: SessionUser | null) => void
  setAuthReady: (ready: boolean) => void
  addToCart: (line: CartLine) => void
  updateCartQty: (productId: string, qty: number) => void
  removeFromCart: (productId: string) => void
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
  cart: readCart(),

  navigate: (v) => set({ view: v }),
  openScan: (token, from) => set({ view: 'scan', scanToken: token, scanReturnView: from ?? get().view }),
  exitScan: () => set({ view: get().scanReturnView || 'home', scanToken: null }),
  setUser: (u) => set({ user: u }),
  setAuthReady: (ready) => set({ authReady: ready }),

  addToCart: (line) => {
    const cart = [...get().cart]
    const existing = cart.find((l) => l.productId === line.productId)
    if (existing) existing.qty += line.qty
    else cart.push(line)
    set({ cart })
    try {
      localStorage.setItem('qrsafe_cart', JSON.stringify(cart))
    } catch {}
  },
  updateCartQty: (productId, qty) => {
    const cart = get().cart
      .map((l) => (l.productId === productId ? { ...l, qty: Math.max(1, qty) } : l))
    set({ cart })
    try {
      localStorage.setItem('qrsafe_cart', JSON.stringify(cart))
    } catch {}
  },
  removeFromCart: (productId) => {
    const cart = get().cart.filter((l) => l.productId !== productId)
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
