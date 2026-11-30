'use client'

import { useSyncExternalStore } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useThemeStore } from '@/store/theme-store'
import { EASE_OUT } from '@/components/shared/reveal'
import { cn } from '@/lib/utils'

const OPTIONS = [
  { id: 'light', icon: Sun, label: 'White clean theme' },
  { id: 'night', icon: Moon, label: 'Night glass theme' },
] as const

const emptySubscribe = () => () => {}

/**
 * Segmented light/night theme switcher for the navbar. The active option
 * slides on a brand-glow thumb. The store persists the choice; hydration is
 * gated via useSyncExternalStore so server HTML and first client render agree.
 */
export default function ThemeToggle({ className }: { className?: string }) {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  const reduce = useReducedMotion()
  // zustand persist rehydrates from localStorage after mount; gate the active
  // thumb on hydration so server output and first client render agree.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )

  const active = mounted ? theme : 'light'

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cn('glass-chip relative flex h-9 items-center rounded-full p-1', className)}
    >
      {OPTIONS.map((opt) => {
        const isActive = active === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => setTheme(opt.id)}
            className="relative flex size-7 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {isActive && (
              <motion.span
                layoutId="theme-toggle-thumb"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 380, damping: 30 }
                }
                className="absolute inset-0 rounded-full bg-brand shadow-[0_4px_16px_-4px_rgba(18,184,166,0.65)]"
              />
            )}
            <motion.span
              aria-hidden="true"
              className={cn(
                'relative z-10 flex items-center justify-center',
                isActive ? 'text-[#04121a]' : 'text-mktsoft',
              )}
              whileHover={reduce ? undefined : { scale: 1.15, rotate: isActive ? 0 : 14 }}
              whileTap={reduce ? undefined : { scale: 0.9 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              <opt.icon className="size-3.5" />
            </motion.span>
          </button>
        )
      })}
    </div>
  )
}
