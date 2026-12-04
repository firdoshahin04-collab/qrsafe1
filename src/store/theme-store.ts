'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeName = 'light' | 'night'

interface ThemeState {
  /** Active marketing theme. Default is the night-glass FX theme so the
   *  sci-fi presentation look lands on the very first visit. */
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
      theme: 'night',
      setTheme: (theme) => set({ theme }),
      toggle: () => set((s) => ({ theme: s.theme === 'night' ? 'light' : 'night' })),
    }),
    { name: 'qrsafe-theme' },
  ),
)
