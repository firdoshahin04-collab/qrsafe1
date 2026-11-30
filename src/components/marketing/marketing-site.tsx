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
import { ScrollProgress, BackToTop } from '@/components/shared/scroll-fx'
import { Ticker, GlowDivider } from '@/components/shared/scroll-3d'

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

export default function MarketingSite({ authOnly }: { authOnly?: boolean }) {
  if (authOnly) {
    return (
      <>
        <ToastHost />
        <AuthPanel />
      </>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <ToastHost />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <ScrollProgress />
      <main id="main" className="flex-1">
        <Hero />
        <Ticker items={TICKER_ITEMS} className="border-y border-line/60 bg-white/60" />
        <HowItWorks />
        <GlowDivider className="mx-auto max-w-6xl" />
        <ProductEcosystem />
        <SignupBanner />
        <LostFound />
        <PrivacyDemo />
        <FamilySafety />
        <GlowDivider className="mx-auto max-w-6xl" />
        <Testimonials />
        <TrustSecurity />
        <FaqSupport />
        <Ticker items={TICKER_ITEMS} className="border-y border-line/60 bg-white/60" />
        <FinalCta />
      </main>
      <Footer />
      {/* Thumb-reach signup CTA for logged-out mobile visitors. */}
      <MobileSignupBar />
      <BackToTop />
    </div>
  )
}
