# Task 2-B — Orders tracker redesigned as a 3D animated experience

Agent: 2-B (customer order tracker 3D/animation upgrade)
Scope: ONLY `src/components/dashboard/views/orders.tsx`. No other file touched.
Request: "redesign order tracker more animated, 3D animation and make it look great."

## What changed (presentational only — data layer untouched)

All interfaces (`Order`, `OrderEvent`, `OrdersPayload`, ...), helpers (`money`, `fmtEventDate`, `parseCustomDetails`), API calls (`useApi('/api/orders')`, `apiPost('/api/support')`), TrackDialog + RefundDialog flows, copy-tracking, aria labels and exports are byte-for-byte the same logic. Every visual is built from semantic tokens (`text-ink`, `text-ink-soft`, `bg-card/70`, `border-line`, `bg-muted/60`, `text-brand`, `bg-brand/10`, `text-danger-soft`, `from-good`) so it works in BOTH night-glass (`html.fx-mode`) and clean light themes. Raw `.glass*` classes were deliberately avoided for surfaces because their light-mode retarget is scoped to `.mkt-root` (dashboard is not inside it); the glass look is composed from `bg-card/70|bg-muted/60 + border-line + backdrop-blur` instead, which is themed in both modes.

### 1. `JourneyStage` — replaces `JourneyTracker` (desktop `sm:` and up)
- Wide glass stage card (`fx-ring` gradient border, `rounded-3xl bg-card/70 backdrop-blur-xl`, aurora wash blobs) living on a **3D diorama plane**: `transformPerspective: 1200`, `rotateX` springs 14deg -> constant 7deg via `whileInView` (viewport once). Whole stage wrapped in `Reveal3D amount={12} lift={36}`. `data-fxa="manual"` opts it out of AutoFx (I own its entrance).
- **The highway**: base `fx-journey-rail` + an animated lane-dash layer (`repeating-linear-gradient` strip, `motion.div` animating `backgroundPositionX: ['0px','-30px']` in a linear loop; renders as a static stripe under reduced motion) + `fx-journey-fill` sweeping to the current stage width (its built-in `fx-rail-shine` white sweep retained). Cancelled: fill becomes a red `danger-soft` gradient road, dashes turn red.
- **The truck**: `fx-truck-glow neon-teal` badge rides the fill edge (same 1.2s EASE_OUT sweep, delay 0.35) with a `y: [0,-3,0]` bounce loop and a trailing light beam (thin brand gradient strip, `origin-right`, scaleX spring 0->1, delay 1.2). DELIVERED: truck is retired and the final node morphs into the celebration (see nodes). CANCELLED: truck replaced by a red Ban badge with spring pop.
- **Stage nodes**: 5 glass orbs (`rounded-2xl backdrop-blur`) pop in with spring, stagger `0.09s`. Done = brand->cyan gradient + check (`fx-node-glow`); delivered final node = green `from-good to-cyan` gradient + check; current = `ping-ring` + `Orbit3D size={84} rings={2}` halo behind it + a pill under the label ("Current stage", or "Delivered" in good tone when arrived); future = muted glass. `whileHover` scale 1.08 / y -3 (spring, disabled under reduced motion). Label + `meta.message` shown per node.
- **Stage meta strip**: three glass chips (`bg-muted/60 border-line backdrop-blur`) — "Order {percent}% of the way" with animated `Counter` (suffix %), "Last update: {last event time}" (falls back to `order.updatedAt` via new optional `fallbackTime` prop), "ETA: Delivered | Cancelled | 2-4 days". Header row adds a live pulse dot + "Stage X of 5" (red "Cancelled" chip when cancelled).
- CANCELLED: red road + Ban badge + glass red-tinted alert panel (motion fade/rise, `border-red-200 bg-red-50 backdrop-blur`).

### 2. `FlightLog` — event timeline upgrade in TrackDialog
- `order.events` render as a vertical flight log inside `Stagger step={0.12}` + `StaggerItem` per row: glass rows (`rounded-xl border-line bg-card/60 backdrop-blur`), gradient status dot (red for CANCELLED events), `ORDER_STATUS_META` label, note, `fmtEventDate` timestamp, and a connecting rail that **draws in via scaleY variants** (nested variant propagation from Stagger; skipped on the last row).
- Empty state: subtle glass dashed row "Tracking events will appear here as your order moves." with a Radio icon.

### 3. Order list cards
- List wrapped in `Stagger step={0.08}` with `StaggerItem` per order; each card gets `Tilt3D max={6}` (h-full preserved). Old per-card `motion.div` mount animation and the outer `Reveal3D` were replaced by the stagger cascade. Each `Card` carries `data-fxa="manual"` so AutoFx does not double-animate (my wrappers own the entrance).
- `MiniProgress` enhanced: each filled segment now ends in a tiny `Check` icon (`text-brand-strong`), unfilled get 4px dots (danger-tinted for the cancelled started segment); shine sweep on the leading edge kept.

### 4. Micro-details
- `SectionHeading` (local): same look as `ui.SectionTitle` plus a 2px brand->violet underline that draws in (`scaleX 0->1`, origin-left) on view; used for Live journey / Timeline / Items / Shipping address (`SectionTitle` import dropped).
- TrackDialog: new slim glass header strip after the dialog header — `Float3D` floating package icon tile (bg-mint, brand-strong icon), order ref (mono), payment method label, payment `Chip`, and total. Payment chip moved here from the status banner to avoid showing it twice; fx-ring status banner otherwise unchanged.
- A11y: all decorative layers (`aria-hidden`) — road/dashes/truck container, orbit halos, ping rings, aurora blobs, underline, beam, Float3D icon wrapper; `ol` lists keep `aria-label`. `useReducedMotion` honored for every loop (dashes render static stripe, truck bounce off, ping rings off, hover/tilt off, `Stagger`/`Reveal3D`/`Orbit3D`/`Float3D`/`Counter` all render static via their built-in reduced-motion paths).

## Animation inventory
1. Stage diorama tilt: rotateX 14->7 spring (whileInView, once).
2. Stage entrance: Reveal3D rise/de-blur.
3. Lane dashes: backgroundPositionX loop 0.9s linear (static under RM).
4. Journey fill: width 0->fillPercent, 1.2s EASE_OUT + CSS fx-rail-shine sweep.
5. Truck travel: left 0->fillPercent (synced with fill).
6. Truck bounce: y [0,-3,0] loop 1.1s.
7. Trailing beam: scaleX 0->1 spring (origin-right).
8. Node pop: spring scale/y stagger 0.09s x5.
9. Node hover: scale 1.08 / y -3 spring.
10. Orbit3D halos (current node; continuous ring rotation; static under RM).
11. "Current stage/Delivered" pill: fade/scale in, delayed per node.
12. Cancelled alert panel: fade/rise.
13. Card list: Stagger cascade (step 0.08) + Tilt3D pointer tilt max 6 + glare.
14. MiniProgress shine sweep (CSS) + new Check node icons.
15. FlightLog rows: Stagger stagger + connecting rail scaleY draw.
16. SectionHeading underlines: scaleX 0->1 on view.
17. Dialog summary strip: Float3D package icon bob/sway.
18. Progress percent: Counter count-up in stage meta chip.

## Verification
- `bun run lint` (eslint .) -> exit 0, zero errors/warnings.
- `bunx tsc --noEmit` -> no errors in orders.tsx (remaining project errors are pre-existing in api routes / lib / examples / scroll-3d.tsx, untouched by this task).
- Dev server: page returns 200, `Compiled in ...` clean, no runtime errors in dev.log.
- No new npm packages, no emojis, no files outside orders.tsx modified.
