'use client'

import { BrandMark } from '@/components/shared/brand-mark'
import { scrollToId } from '@/components/shared/scroll-to'
import { useAppStore } from '@/store/app-store'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'How it works', id: 'how-it-works' },
      { label: 'Products', id: 'products' },
      { label: 'Family safety', id: 'family-safety' },
      { label: 'Privacy controls', id: 'privacy' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', id: 'home' },
      { label: 'Contact', id: 'support' },
      { label: 'Privacy', id: 'privacy' },
      { label: 'Security', id: 'security' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'FAQ & help', id: 'support' },
      { label: 'Lost & found demo', id: 'lost-found' },
    ],
  },
]

export default function Footer() {
  const year = new Date().getFullYear()
  const navigate = useAppStore((s) => s.navigate)

  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <BrandMark className="h-7 w-7 text-ink" />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">
                QR<span className="text-brand">Safe</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
              Your identity. Your belongings. Your control.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-secondary px-3 py-1 text-xs font-medium text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-good" />
              Made in India
            </span>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} className="lg:col-span-2" aria-label={col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                {col.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      onClick={() => scrollToId(link.id)}
                      className="text-sm text-ink-soft transition-colors hover:text-brand-strong"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="lg:col-span-1" aria-hidden="true" />
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-ink-soft">
            © {year} QRSafe Labs · Made in India ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('security')}
              className="underline-offset-2 hover:text-ink hover:underline"
            >
              Terms
            </button>{' '}
            ·{' '}
            <button
              type="button"
              onClick={() => scrollToId('privacy')}
              className="underline-offset-2 hover:text-ink hover:underline"
            >
              Privacy Policy
            </button>
          </p>
          <div className="flex items-center gap-4 text-xs text-ink-soft">
            <a
              href="mailto:help@qrsafe.in"
              className="transition-colors hover:text-brand-strong"
            >
              help@qrsafe.in
            </a>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="text-[11px] text-ink-soft/70 transition-colors hover:text-ink"
            >
              Administrator access
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
