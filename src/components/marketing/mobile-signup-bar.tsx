'use client'

import { useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { EASE_OUT } from '@/components/shared/reveal'

/**
 * Sticky bottom call-to-action for logged-out visitors on small screens.
 * The navbar pill keeps signup one tap away at the top of the page; this
 * bar catches visitors who scroll deep into the page so signup is always
 * within thumb reach. It never renders for signed-in users and is a no-op
 * on desktop (lg and up), where the navbar CTAs are always visible.
 */
export default function MobileSignupBar() {
  const [visible, setVisible] = useState(false)
  const reduce = useReducedMotion()
  const user = useAppStore((s) => s.user)
  const openAuth = useAppStore((s) => s.openAuth)
  const { scrollY } = useScroll()

  // Appear once the visitor is past the hero's own CTAs.
  useMotionValueEvent(scrollY, 'change', (v) => setVisible(v > 480))

  if (user) return null

  return (
    <>
      {/* Reserve the bar's height at the end of the page so it never covers
          the footer's last row when it slides in. */}
      <div className="h-[74px] lg:hidden" aria-hidden="true" />
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={reduce ? false : { y: 96, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? undefined : { y: 96, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            role="complementary"
            aria-label="Quick sign up"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-white/85 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-14px_40px_-18px_rgba(16,27,43,0.35)] backdrop-blur-md lg:hidden"
          >
            <div className="mx-auto flex w-full max-w-lg items-center gap-2 px-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-ink">
                  Free QR identity
                </p>
                <p className="hidden min-[420px]:block truncate text-[11px] leading-tight text-ink-soft">
                  Set up in 30 seconds - no app needed
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAuth('signin')}
                className="h-11 shrink-0 rounded-xl px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="group inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand to-brand-strong px-4 text-[13px] font-bold text-white shadow-[0_10px_24px_-10px_rgba(18,184,166,0.8)] transition-shadow hover:shadow-[0_14px_30px_-10px_rgba(18,184,166,0.9)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Sparkles className="size-3.5" />
                Sign up
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
