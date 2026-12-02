'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LifeBuoy,
  Package,
  QrCode,
  ScanLine,
  ShoppingBag,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { useDeviceStore } from '@/store/device-store'
import { scrollToId } from '@/components/shared/scroll-to'
import { EASE_OUT } from '@/components/shared/reveal'
import { cn } from '@/lib/utils'

/**
 * QuickLauncher - every QRSafe feature, one tap from anywhere.
 *
 * A glassy floating orb sits at the bottom-right of the marketing site and
 * opens a "launchpad" panel: explore sections for visitors, and the user's
 * dashboard destinations once signed in. This is the answer to "make all
 * features easy to access by home screen" - no digging through menus.
 */

interface LaunchItem {
  icon: LucideIcon
  label: string
  hint: string
  accent: string
  onClick: () => void
}

const EXPLORE_TARGETS = [
  { id: 'home', label: 'Home', hint: 'Back to the top', accent: 'text-brand' },
  { id: 'how-it-works', label: 'How it works', hint: '3D demo journey', accent: 'text-cyan' },
  { id: 'products', label: 'QR Store', hint: 'Tags & identity kits', accent: 'text-violet' },
  { id: 'family-safety', label: 'Family safety', hint: 'Guardian hub', accent: 'text-coral' },
  { id: 'privacy', label: 'Privacy demo', hint: 'See what strangers see', accent: 'text-brand' },
  { id: 'support', label: 'Support', hint: 'FAQ & live help', accent: 'text-cyan' },
] as const

export default function QuickLauncher() {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()
  const isMobile = useDeviceStore((s) => s.isMobile)
  const rootRef = useRef<HTMLDivElement>(null)

  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)

  // Escape closes, click-outside closes, focus moves into the panel and is
  // restored to the orb on close (keyboard/AT users can actually operate it).
  const orbRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        // Basic focus trap across the focusable items inside the panel.
        const items = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    // Move focus to the first menu item after the entrance animation starts.
    const t = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>('button:not([disabled])')
      first?.focus()
    }, 120)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
      window.clearTimeout(t)
      orbRef.current?.focus()
    }
  }, [open, setOpen])

  const goSection = (id: string) => {
    setOpen(false)
    // Give the panel a beat to close before gliding to the section.
    window.setTimeout(() => scrollToId(id), 90)
  }

  const explore: LaunchItem[] = EXPLORE_TARGETS.map((t) => ({
    icon: t.id === 'home' ? QrCode : t.id === 'products' ? ShoppingBag : t.id === 'family-safety' ? Users : t.id === 'privacy' ? Lock : t.id === 'how-it-works' ? GraduationCap : LifeBuoy,
    label: t.label,
    hint: t.hint,
    accent: t.accent,
    onClick: () => goSection(t.id),
  }))

  const account: LaunchItem[] = user
    ? [
        {
          icon: LayoutDashboard,
          label: 'Dashboard',
          hint: 'Your command centre',
          accent: 'text-brand',
          onClick: () => {
            setOpen(false)
            openDashboard()
          },
        },
        {
          icon: QrCode,
          label: 'My QR identities',
          hint: 'Manage every tag',
          accent: 'text-violet',
          onClick: () => {
            setOpen(false)
            openDashboard('qrs')
          },
        },
        {
          icon: Package,
          label: 'My items',
          hint: 'Belongings on record',
          accent: 'text-cyan',
          onClick: () => {
            setOpen(false)
            openDashboard('items')
          },
        },
        {
          icon: ShoppingBag,
          label: 'My orders',
          hint: 'Live 3D tracking',
          accent: 'text-coral',
          onClick: () => {
            setOpen(false)
            openDashboard('orders')
          },
        },
      ]
    : [
        {
          icon: Sparkles,
          label: 'Create free account',
          hint: '30-second setup',
          accent: 'text-brand',
          onClick: () => {
            setOpen(false)
            openAuth('register')
          },
        },
        {
          icon: LayoutDashboard,
          label: 'Sign in',
          hint: 'Open your dashboard',
          accent: 'text-violet',
          onClick: () => {
            setOpen(false)
            openAuth('signin')
          },
        },
      ]

  return (
    <div ref={rootRef} className="fixed bottom-[5.75rem] right-4 z-[55] lg:bottom-6 lg:right-6">
      {/* Launchpad panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            role="menu"
            aria-label="Quick access to all QRSafe features"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.92, rotateX: -10 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 14, scale: 0.94, rotateX: -8, transition: { duration: 0.22 } }}
            transition={{ duration: 0.32, ease: EASE_OUT }}
            style={{ perspective: 900, transformOrigin: 'bottom right' }}
            className={cn(
              'glass-strong fx-ring absolute bottom-16 right-0 w-[min(21rem,calc(100vw-2rem))] rounded-3xl p-3 neon-teal',
              'max-h-[min(70vh,34rem)] overflow-y-auto thin-scroll',
            )}
          >
            <p className="px-2 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white/45">
              Explore QRSafe
            </p>
            <div className="grid grid-cols-1 gap-1">
              {explore.map((item, i) => (
                <motion.button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  initial={reduce ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, delay: reduce ? 0 : 0.03 + i * 0.04, ease: EASE_OUT }}
                  onClick={item.onClick}
                  className="group flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  <span className="glass-chip flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110">
                    <item.icon className={cn('size-4', item.accent)} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-white">{item.label}</span>
                    <span className="block truncate text-[10px] text-white/50">{item.hint}</span>
                  </span>
                </motion.button>
              ))}
            </div>

            <div className="mx-2 my-2 h-px bg-white/10" aria-hidden="true" />
            <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-white/45">
              {user ? 'Your QRSafe' : 'Get started'}
            </p>
            <div className="grid grid-cols-1 gap-1">
              {account.map((item, i) => (
                <motion.button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  initial={reduce ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, delay: reduce ? 0 : 0.16 + i * 0.04, ease: EASE_OUT }}
                  onClick={item.onClick}
                  className="group flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  <span className="glass-chip flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110">
                    <item.icon className={cn('size-4', item.accent)} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-white">{item.label}</span>
                    <span className="block truncate text-[10px] text-white/50">{item.hint}</span>
                  </span>
                </motion.button>
              ))}
            </div>

            <p className="flex items-center justify-center gap-1.5 pb-1 pt-2 text-[10px] text-white/40">
              <ScanLine className="size-3" aria-hidden="true" />
              Scanning a tag? Point any phone camera at the QR.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Launcher orb */}
      <motion.button
        ref={orbRef}
        type="button"
        aria-label={open ? 'Close quick access launcher' : 'Open quick access launcher'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        whileHover={reduce ? undefined : { scale: 1.06 }}
        whileTap={reduce ? undefined : { scale: 0.94 }}
        initial={reduce ? false : { opacity: 0, scale: 0.6, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        className="glass-strong group relative flex size-12 items-center justify-center rounded-full text-white neon-teal"
      >
        {!reduce && (
          <span
            aria-hidden="true"
            className="ping-ring absolute inset-0 rounded-full border-2 border-brand/35"
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="close"
              initial={reduce ? false : { rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={reduce ? undefined : { rotate: 90, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="flex"
            >
              <X className="size-5" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="grid"
              initial={reduce ? false : { rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={reduce ? undefined : { rotate: -90, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="flex"
            >
              <LayoutGrid className="size-5 text-brand" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
        {/* Always-visible affordance label on desktop; compact on phones. */}
        {!open && !isMobile && (
          <span className="pointer-events-none absolute right-14 hidden whitespace-nowrap rounded-full glass-chip px-3 py-1 text-[11px] font-semibold text-white/85 opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:block" aria-hidden="true">
            All features
          </span>
        )}
      </motion.button>
    </div>
  )
}
