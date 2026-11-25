# ANIMATION_GUIDE.md

Motion serves comprehension — never blocks interaction. All animation respects `prefers-reduced-motion` and the in-app reduced-motion preference (class `a11y-reduced-motion` on `<html>`).

## Techniques used
- **framer-motion only** (no GSAP dependency added). `useScroll` + `useTransform` for scroll storytelling; `useSpring`/`useMotionValue` for pointer parallax; `AnimatePresence` for crossfades; `whileInView` for staggered entrances.
- **CSS keyframes** for ambient loops: `float-y` (6-9s), `scan-sweep` (scan beam), `ping-ring` (radar), `pulse-dot`, `shimmer-sweep`.

## Signature moments
1. **Hero scene** — CSS-3D composition (perspective 1200px): phone + real QR tag + emergency card. Mouse parallax ±6deg spring; layers translate at different scroll rates; scan beam loops over the QR. Graceful static fallback if the demo QR fetch fails.
2. **How It Works** — 300vh sticky sequence; 6 steps crossfade against a central phone visual; progress bar 1/6→6/6; mobile falls back to vertical reveals.
3. **Lost & Found demo** — auto-cycling 5-stage phone mock (2.4s cadence, clickable dots, pauses for reduced motion).
4. **Privacy demo** — live binding: toggles instantly re-render the "finder view" preview; sensitive-field enabling shows an amber warning before applying.
5. **Status transitions** — dashboards animate badge/text swap only after the API confirms; no optimistic fake success.

## Performance rules followed
- GPU-friendly transforms only (translate/rotate/opacity/scale); no layout-thrashing scroll handlers.
- No WebGL; heavy scenes are pure compositing — stable on low-power devices.
- Ambient loops are few, slow, and blur-based (cheap).
- Entrance animations ≤600ms with stagger ≤80ms; dialogs open fast (no blocking delays).
- Scroll listeners consolidated through framer-motion events; components clean up on unmount.
