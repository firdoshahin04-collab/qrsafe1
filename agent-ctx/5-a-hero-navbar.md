# Task 5-a — Hero + Navbar premium 3D scroll upgrade (work record)

## Files changed (only owned files)
1. `src/components/marketing/hero.tsx`
2. `src/components/marketing/navbar.tsx`

## Hero changes
- Visual column re-chained exactly per spec: `ScrollZoom(from=0.9, blur=6)` outermost > entrance `motion.div` (existing mount entrance preserved, now `relative isolate` so negative-z decor stays contained in its own stacking context) > decor > `Float3D(y=9, rotate=1.2, duration=7)` > `Tilt3D(max=8, glare)` > `HeroScene`.
- `Orbit3D(size=380, rings=2, duration=18)` absolutely centered behind mockup: `pointer-events-none absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2`. Visible above section bg because the wrapper has `isolate` (ScrollZoom's animated `filter` also creates a stacking context, so `-z-10` cannot sink behind `.hero-mesh`).
- Perspective grid floor added under mockup: h-40, inset-x-0 bottom-0, -z-10, pointer-events-none, teal 1px line gradients (rgba(18,184,166,0.07)), bg 44px, `[transform:perspective(600px)_rotateX(58deg)]`, radial mask, opacity-70. Static (no animation).
- Floating stat chips: "Scan verified" (ShieldCheck, text-brand) top-right; "Family notified" (BellRing, text-violet) bottom-left. Style: `rounded-full border border-line bg-white/85 px-3.5 py-2 text-xs font-semibold text-ink shadow-lg backdrop-blur`. Both `aria-hidden="true"` (decorative), inside a `pointer-events-none absolute inset-0 z-20` layer.
- All existing copy, buttons, handlers, aria-labels, trust chips, stats, ticker, scroll cue unchanged. No blue/indigo. Only transform/opacity/filter animated. Section already `overflow-hidden`; chips kept within column bounds (+/-8px into page padding max), no horizontal overflow.
- Left column untouched (existing sequential mount choreography kept; optional Stagger deliberately skipped because Stagger is whileInView-based with no delay prop and would flatten the existing load choreography of the microcopy rows).

## Navbar changes (minimal per spec)
- `motion.nav` scrolled-state transition narrowed from `transition-all` to `transition-[box-shadow,background-color,border-color,backdrop-filter] duration-300` (smooth scrolled state, also avoids CSS-transitioning framer's inline transform).
- Desktop "Create free account" CTA (the signup CTA; it is `bg-ink`, no gradient variant exists): added `transition-all duration-300 hover:shadow-lg hover:shadow-brand/25 active:scale-[0.97]` (CSS route chosen over motion wrap).
- NOT touched: cart menu, dropdown, mobile sheet, mobile "Sign up" pill, Dashboard button, all links/aria-labels/visibility conditions.

## Components used (props)
- ScrollZoom `{ from: 0.9, blur: 6 }`
- Float3D `{ y: 9, rotate: 1.2, duration: 7 }` (mockup); Float3D `{ y: 7, rotate: 1.4, duration: 6 }` (chips layer)
- Tilt3D `{ max: 8, glare: true }`
- Orbit3D `{ size: 380, rings: 2, duration: 18 }`

## Lint
- `bunx eslint src/components/marketing/hero.tsx src/components/marketing/navbar.tsx` -> 0 errors, 0 warnings.
- Full `bun run lint` has 1 PRE-EXISTING error in `src/components/shared/scroll-3d.tsx:161` (`react-hooks/set-state-in-effect` inside `Counter`: `setN(value)` called synchronously in effect for the reduced-motion branch). That file is explicitly NOT owned by task 5-a and must not be edited by me — flagging for the scroll-3d owner. Not caused by my changes.

## Dev server
- Compiles clean; `GET / 200` after changes.

## Concerns / deviations
1. HARD RULE 7 (max 2 Float3D in hero) conflicts with spec detail "each chip wrapped in Float3D (durations 6/7.5, delays 0/0.9)" + the mockup chain Float3D = 3 instances. Resolved in favor of the hard rule: 2 Float3D total — mockup chain uses the exact spec props; both chips share ONE Float3D layer (duration 6, delay 0, y=7, rotate=1.4) so they still float relative to the 7s mockup float (differential parallax). Chips do not have individual durations/delays. If a third Float3D is ever allowed, split the layer and give chips duration 6/delay 0 and duration 7.5/delay 0.9.
2. On mobile the chips intentionally overlap the device bezel edges slightly (premium layered look, Stripe-style); verified no text-dense areas are covered and no horizontal overflow (section also has overflow-hidden).
3. `hero-scene.tsx` already has its own mouse-parallax; combined with Tilt3D the motion is subtle on both axes (verified pointer handlers don't conflict).
