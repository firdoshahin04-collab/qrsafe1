/**
 * QRSafe brand mark - a QR glyph drawn with SVG primitives (never an image).
 * Strokes follow currentColor; the accent cells use the brand palette.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2.75"
        y="2.75"
        width="7"
        height="7"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect x="5.1" y="5.1" width="2.3" height="2.3" rx="0.5" fill="currentColor" />
      <rect
        x="14.25"
        y="2.75"
        width="7"
        height="7"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect x="16.6" y="5.1" width="2.3" height="2.3" rx="0.5" fill="currentColor" />
      <rect
        x="2.75"
        y="14.25"
        width="7"
        height="7"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <rect x="5.1" y="16.6" width="2.3" height="2.3" rx="0.5" fill="currentColor" />
      <rect x="14.25" y="14.25" width="3.1" height="3.1" rx="0.6" fill="#12B8A6" />
      <rect x="17.9" y="14.25" width="3.35" height="1.6" rx="0.5" fill="currentColor" />
      <rect x="14.25" y="18" width="1.6" height="1.6" rx="0.4" fill="#45CBE8" />
      <rect x="16.5" y="18" width="4.75" height="1.6" rx="0.5" fill="currentColor" />
      <rect x="19.1" y="16.2" width="2.15" height="1.6" rx="0.5" fill="currentColor" />
    </svg>
  )
}

/** Full wordmark lockup: glyph + "QR" + brand-coloured "Safe". */
export function BrandWordmark({
  markClassName = 'h-7 w-7 text-ink',
  textClassName = 'text-lg font-semibold text-ink',
}: {
  markClassName?: string
  textClassName?: string
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <BrandMark className={markClassName} />
      <span className={`font-display tracking-tight ${textClassName}`}>
        QR<span className="text-brand">Safe</span>
      </span>
    </span>
  )
}
