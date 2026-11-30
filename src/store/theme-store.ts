'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeName = 'light' | 'night'

interface ThemeState {
  /** Active marketing theme. Default is the clean white theme. */
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
  toggle: () => void
}

/**
 * Marketing-site colour theme. Persisted to localStorage under
 * `qrsafe-theme`; an inline boot script in the root layout replays the
 * stored choice onto <html> before first paint to avoid a flash.
 */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      toggle: () => set((s) => ({ theme: s.theme === 'night' ? 'light' : 'night' })),
    }),
    { name: 'qrsafe-theme' },
  ),
)
