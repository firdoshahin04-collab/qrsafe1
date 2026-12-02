'use client'

/**
 * auto-fx.tsx — full-site scroll-reveal engine.
 *
 * Mounts once per shell (marketing site, customer dashboard, admin console)
 * and automatically gives every card-like surface a 3D scroll-in animation:
 * cards fly in from alternating directions as they enter the viewport.
 *
 * Design constraints:
 * - Transform/opacity only, so layout never breaks.
 * - Skips dialogs, popovers, toasts, sheets (Radix portals + roles).
 * - Skips inputs/buttons/labels — only "card-like" blocks animate.
 * - Honors prefers-reduced-motion and the app's a11y reduced-motion class.
 * - Once revealed, elements keep their state (no re-animation on scroll up).
 */

import { useEffect } from 'react'

const VARIANT_CYCLE = ['up', 'left', 'right', 'flip', 'zoom', 'drop'] as const

const CARD_SELECTOR = [
  '.bg-card',
  '.glass',
  '.glass-strong',
  '.liquid-glass',
  '.fx-tile',
].join(', ')

/** Subtrees already animated by framer-motion (Reveal/Stagger/PerspectiveGrid)
 *  carry data-fxa-scope="off" - AutoFx must NOT touch them or two competing
 *  transform systems fight mid-scroll and visually stretch/distort cards. */
const FXA_SCOPE_OFF = '[data-fxa-scope="off"]'

const SKIP_HOST_SELECTOR = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[data-slot="dialog-content"]',
  '[data-radix-popper-content-wrapper]',
  '[data-sonner-toaster]',
  '[data-state="open"][role="menu"]',
  '.fxa-skip',
].join(', ')

const SKIP_TAG = new Set(['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'LABEL', 'SVG', 'IMG', 'CODE', 'TD', 'TH'])

function reducedMotionPreferred(): boolean {
  if (typeof window === 'undefined') return true
  if (document.documentElement.classList.contains('a11y-reduced-motion')) return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Decides whether an element is a "card-like" block worth animating.
 * Requires a real box: rounded corners and a border/background, and skips
 * tiny elements (chips, badges, dots) that would look noisy flying in.
 */
function isCardLike(el: HTMLElement): boolean {
  if (SKIP_TAG.has(el.tagName)) return false
  if (el.closest(SKIP_HOST_SELECTOR)) return false
  if (el.closest(FXA_SCOPE_OFF)) return false
  if (el.hasAttribute('data-fxa')) return false
  const cls = el.className
  if (typeof cls !== 'string' || !cls) return false
  const rounded = /\b(rounded-(sm|md|lg|xl|2xl|3xl)|rounded-[[])/.test(cls)
  const bordered = /\bborder\b|\bborder-line\b|\bborder-white\/|bg-card|glass|fx-tile/.test(cls)
  if (!rounded || !bordered) return false
  // Very small inline elements should not fly around.
  const rect = el.getBoundingClientRect()
  if (rect.width < 120 || rect.height < 56) return false
  return true
}

export function AutoFx({ scopeSelector = 'main' }: { scopeSelector?: string }) {
  useEffect(() => {
    const root = document.querySelector(scopeSelector)
    if (!root) return
    if (reducedMotionPreferred()) return

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('fxa-in')
            io.unobserve(entry.target)
          }
        }
      },
      // Trigger well BEFORE the card is visible (28% of viewport height): the
      // 0.26s entrance then finishes before the card even reaches the lower
      // third of the screen, so fast scrollers never catch half-animated cards
      // (owner complaint: "me scroll kar leta hu phir bhi product chote hote hai").
      { rootMargin: '0px 0px 28% 0px', threshold: 0.01 },
    )

    let variantIndex = 0
    const pending = new Set<HTMLElement>()
    let flushScheduled = false

    const process = (elements: HTMLElement[]) => {
      let added = 0
      for (const el of elements) {
        if (!root.contains(el)) continue
        if (!isCardLike(el)) continue
        // Stagger siblings that are cards sharing the same parent.
        const parent = el.parentElement
        let siblingIndex = 0
        if (parent) {
          let seen = 0
          for (const child of Array.from(parent.children)) {
            if (child instanceof HTMLElement && (child.hasAttribute('data-fxa') || isCardLike(child))) {
              if (child === el) siblingIndex = seen
              seen += 1
            }
          }
        }
        const delay = Math.min(siblingIndex * 30, 110)
        el.setAttribute('data-fxa', '')
        el.setAttribute('data-fxa-variant', VARIANT_CYCLE[variantIndex % VARIANT_CYCLE.length])
        el.style.setProperty('--fxa-delay', `${delay}ms`)
        variantIndex += 1
        el.classList.add('fxa')
        // Already on screen: reveal on the next frame so the transition runs.
        io.observe(el)
        added += 1
        if (added > 60) break
      }
      return added
    }

    const flush = () => {
      flushScheduled = false
      const batch = Array.from(pending)
      pending.clear()
      if (batch.length === 0) return
      requestAnimationFrame(() => process(batch))
    }

    const schedule = (el: HTMLElement) => {
      pending.add(el)
      if (!flushScheduled) {
        flushScheduled = true
        window.setTimeout(flush, 60)
      }
    }

    // Pass 1: everything already in the DOM.
    const existing = Array.from(root.querySelectorAll<HTMLElement>(CARD_SELECTOR))
    process(existing)

    // Pass 2: watch for dynamically mounted cards (tab switches, data loads).
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof HTMLElement)) continue
          if (node.matches?.(SKIP_HOST_SELECTOR)) continue
          schedule(node)
          for (const child of node.querySelectorAll<HTMLElement>(CARD_SELECTOR)) {
            schedule(child)
          }
        }
      }
    })
    mo.observe(root, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
      // Never leave content invisible if the component unmounts mid-animation.
      root.querySelectorAll<HTMLElement>('.fxa:not(.fxa-in)').forEach((el) => {
        el.classList.add('fxa-in')
        el.classList.remove('fxa')
      })
    }
  }, [scopeSelector])

  return null
}
