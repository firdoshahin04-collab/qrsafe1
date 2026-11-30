# Task 5-b — 3D scroll upgrade: how-it-works + product-ecosystem (agent-5b)

## Files changed (owned files only)

### 1. src/components/marketing/how-it-works.tsx
- Added decorative depth layer BEHIND the pinned stage: one `Parallax(speed=36)` (from shared/reveal) inside a clipped, `aria-hidden`, `pointer-events-none` wrapper (`absolute inset-0 overflow-hidden`) containing 2 soft blobs (`bg-brand/10`, `bg-violet/10`, `rounded-full blur-3xl`, inset positions -> no section overflow, no risk to sticky).
  - Note: `overflow-hidden` was NOT put on the section (would break `position: sticky`); blobs are contained via the decoration wrapper + inset placement instead (spec's allowed alternative).
- Added ghost numeral "06" wrapped in `ScrollRotate(from=10)` (from shared/scroll-3d), absolutely positioned in the section (OUTSIDE the sticky math layer), `aria-hidden`, `pointer-events-none`, `select-none`, `hidden lg:block`.
- Added `StepSettle` helper: `motion.div` with `initial={{opacity:0, rotateX:6, y:18, transformPerspective:900}}` / `whileInView={{opacity:1, rotateX:0, y:0, transformPerspective:900}}`, `viewport={{once:true}}`, `transition 0.7 EASE_OUT`, `useReducedMotion` -> `initial={false}`. Transform/opacity only.
  - Applied INSIDE each `StepLayer` (left copy content + `PhoneStepScreen` with `className="h-full"`). Does NOT touch scroll math.
- Section got `relative`; content wrapper got `relative` (paint order so decor stays behind content; safe for sticky).
- Removed pre-existing unused `useEffect` import (lint hygiene).
- KEPT: badge pulse/glow-ring animations, progress bars, `ping-ring`, all copy/ids, MobileSteps scroll-linked line.

### 2. src/components/marketing/product-ecosystem.tsx
- Added `AuroraBlobs(variant="violet")` as first child of section (section + content wrapper got `relative`).
- Wrapped the product-card `Stagger` grid in `PerspectiveGrid(tilt=14, from=0.92)`. Loading/error/empty states remain outside it. `key={filter}` kept on Stagger.
- `Tilt3D` on each card confirmed; set to spec `max={7}` with explicit `glare` (was `max={6}`).
- Converted real number "4.8 loved by families" to `Counter value={4.8} decimals={1}`. No other real numbers nearby -> nothing else added; trust bar icons/text untouched.
- `Float3D(duration=6.5, y=5, rotate=2)` wraps the existing "Bestseller" badge (only rendered instance is the first card). Positioning classes moved to the Float3D wrapper; visuals unchanged.
- KEPT: all card content, links, cart/dialog behavior, `ProductIcon` export, Stagger/StaggerItem structure.

## Toolkit imports used
- reveal.tsx: `Parallax`, `EASE_OUT` (+ existing `Reveal`, `Reveal3D`, `Tilt3D`, `AuroraBlobs`)
- scroll-3d.tsx: `ScrollRotate`, `PerspectiveGrid`, `Counter`, `Float3D`

## StepLayer math — FROZEN, untouched (verbatim, how-it-works.tsx lines 123-149)
```tsx
/** Crossfades one layer in/out across its slice of the scroll progress. */
function StepLayer({
  index,
  count,
  progress,
  children,
}: {
  index: number
  count: number
  progress: MotionValue<number>
  children: React.ReactNode
}) {
  const seg = 1 / count
  // The first step must be fully visible before any scrolling happens,
  // otherwise the sticky story opens on a completely blank screen.
  const first = index === 0
  const stops = first
    ? [0, seg - 0.055, seg]
    : [index * seg, index * seg + 0.055, (index + 1) * seg - 0.055, (index + 1) * seg]
  const opacity = useTransform(progress, stops, first ? [1, 1, 0] : [0, 1, 1, 0])
  const y = useTransform(progress, stops, first ? [0, 0, -16] : [16, 0, 0, -16])
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-0">
      {children}
    </motion.div>
  )
}
```
Also untouched: `StickyStory` `useScroll({target: ref, offset: ['start start','end end']})`, `h-[300vh]`, `sticky top-0 h-screen overflow-hidden`, `progressScale`, MobileSteps offsets `['start 82%','end 55%']`.

## Performance budget
- how-it-works.tsx: 1 Parallax, 1 ScrollRotate, 0 Float3D/PerspectiveGrid. New step animations are whileInView (not scroll-linked).
- product-ecosystem.tsx: 1 PerspectiveGrid, 1 Float3D, 0 Parallax. AuroraBlobs is toolkit usage.

## Lint
- `bunx eslint` on the two owned files: PASS (0 problems).
- Full `bun run lint`: only pre-existing error in `src/components/shared/scroll-3d.tsx` (react-hooks/set-state-in-effect in Counter) — shared toolkit file outside my ownership, not edited per task rules.
- Dev server compiles clean (`✓ Compiled` in dev.log).
