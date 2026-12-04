'use client'

import { useEffect, useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import Navbar from './navbar'
import MobileSignupBar from './mobile-signup-bar'
import Hero from './hero'
import HowItWorks from './how-it-works'
import ProductEcosystem from './product-ecosystem'
import SignupBanner from './signup-banner'
import LostFound from './lost-found'
import PrivacyDemo from './privacy-demo'
import FamilySafety from './family-safety'
import TrustSecurity from './trust-security'
import Testimonials from './testimonials'
import FaqSupport from './faq-support'
import FinalCta from './final-cta'
import Footer from './footer'
import AuthPanel from './auth-panel'
import QuickLauncher from './quick-launcher'
import { ScrollProgress, BackToTop } from '@/components/shared/scroll-fx'
import { Ticker } from '@/components/shared/scroll-3d'
import { AutoFx } from '@/components/shared/auto-fx'
import FeatureHub from './feature-hub'
import { useThemeStore } from '@/store/theme-store'

const TICKER_ITEMS = [
  'Lost & Found QR',
  'Instant Scan Alerts',
  'Family Safety Hub',
  '100% Private by Design',
  'Fraud Shield',
  'Trusted across India',
]

/**
 * Guards against double toaster viewports: sonner is documented as mounted
 * globally, but if no sonner instance is present in the DOM after boot this
 * host mounts one so all marketing toasts are visible.
 */
function ToastHost() {
  const [mounted, setMounted] = useState(false)
  const [skip, setSkip] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSkip(Boolean(document.querySelector('[data-sonner-toaster]')))
      setMounted(true)
    }, 80)
    return () => window.clearTimeout(id)
  }, [])

  if (!mounted || skip) return null
  return <Toaster position="bottom-right" closeButton />
}

/**
 * Fixed cosmic backdrop: aurora nebulas + drifting light orbs + twinkling
 * stars + neon grid. Sits behind every marketing section; purely decorative.
 * The slow-drifting orbs are what liquid-glass panels refract - glass reads
 * as glass only when light MOVES behind it (iPhone liquid-glass effect).
 */
function CosmosBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 fx-cosmos">
      <span className="fx-orb fx-orb-a" />
      <span className="fx-orb fx-orb-b" />
      <span className="fx-orb fx-orb-c" />
      <div className="fx-stars absolute inset-0" />
      <div className="fx-grid absolute inset-0" />
      {/* Horizon glow line that anchors the deep-space look */}
      <div className="fx-divider absolute left-0 right-0 top-[38%] opacity-40" />
    </div>
  )
}

export default function MarketingSite({ authOnly }: { authOnly?: boolean }) {
  // Drive the document theme from the persisted store. The marketing site
  // defaults to the clean white theme; the night-glass FX theme is applied
  // via `html.fx-mode` (pre-painted by the boot script when stored).
  // Dashboard, admin and scan views never mount this component, so they stay
  // on the original light theme untouched.
  const theme = useThemeStore((s) => s.theme)
  useEffect(() => {
    document.documentElement.classList.toggle('fx-mode', theme === 'night')
    return () => document.documentElement.classList.remove('fx-mode')
  }, [theme])

  if (authOnly) {
    return (
      <>
        <ToastHost />
        <AuthPanel />
      </>
    )
  }

  return (
    <div className="fx-shell mkt-root relative flex min-h-screen flex-col">
      <ToastHost />
      <CosmosBackdrop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <ScrollProgress />
      <AutoFx />
      <main id="main" className="flex-1">
        <Hero />
        <Ticker items={TICKER_ITEMS} className="mkt-ticker" />
        <FeatureHub />
        <HowItWorks />
        <div className="fx-divider mx-auto max-w-6xl" aria-hidden="true" />
        <ProductEcosystem />
        <SignupBanner />
        <LostFound />
        <PrivacyDemo />
        <FamilySafety />
        <div className="fx-divider mx-auto max-w-6xl" aria-hidden="true" />
        <Testimonials />
        <TrustSecurity />
        <FaqSupport />
        <Ticker items={TICKER_ITEMS} className="mkt-ticker" />
        <FinalCta />
      </main>
      <Footer />
      {/* Thumb-reach signup CTA for logged-out mobile visitors. */}
      <MobileSignupBar />
      <BackToTop />
      {/* One-tap access to EVERY feature, from anywhere on the site. */}
      <QuickLauncher />
    </div>
  )
}
