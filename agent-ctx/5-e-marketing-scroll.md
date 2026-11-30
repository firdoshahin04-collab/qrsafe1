# Task 5-e — Trust/FAQ/Final-CTA/Footer premium scroll upgrade (work record)

## Files changed (only owned files touched)
1. `src/components/marketing/trust-security.tsx`
2. `src/components/marketing/faq-support.tsx`
3. `src/components/marketing/final-cta.tsx`
4. `src/components/marketing/footer.tsx`

## Changes summary

### trust-security.tsx
- Feature-card GRID (Stagger/StaggerItem/Tilt3D, md:grid-cols-6) converted to **ScrollStack** (`cards`, `cardClassName="rounded-2xl border border-line bg-white p-6 shadow-sm"`, `stickyOffset={104}`), area wrapped `mx-auto w-full max-w-3xl`. Cards keep existing icon+title+text + accent tokens; light panels contrast the dark `bg-ink` band.
- Removed `overflow-hidden` from `<section id="security">` — REQUIRED: sticky positioning breaks under overflow-clipping ancestors; global `html,body{overflow-x:clip}` (globals.css:331) keeps horizontal safety and `clip` does not create a scroll container, so sticky works. Orbit (240px) and ping-ring (112px x1.6 = ~179px) are both contained in a `size-60` wrapper.
- Added **Orbit3D(size=240, rings=1, duration=15)** absolutely behind the shield panel (pointer-events-none, inside `relative grid size-60 place-items-center` wrapper, shield gets `relative z-10`).
- Kept: SlideIn-left header, WordReveal heading, all copy, shield visual (ping-ring + pulse-dot), bottom disclaimer Reveal. TrustItem lost unused `span`/`large` fields (grid gone). No numeric stats → Counter skipped.
- Performance: exactly 1 ScrollStack + 1 Orbit3D; no new infinite loops beyond those.

### faq-support.tsx
- Added **ScrollRotate(from=5)** around the support-card icon medallion (LifeBuoy, `shrink-0`).
- Added one **Parallax(speed=26)** decorative mint blob (`size-72 bg-mint/50 blur-3xl`) in an `absolute inset-0 overflow-hidden` aria-hidden wrapper (contained, `max-sm:hidden`), painted under the `relative` content grid.
- **Easter egg FROZEN and byte-identical** (verified post-edit, lines 64–78 + button lines 153–166): `aria-label="Support email"`, `onClick={onSupportEmailTap}`, tapCount/lastTapAt/2500ms/5-tap/`navigate('admin')` all untouched. FAQ content/accordion + Reveal3D/Stagger entrances + ContactForm untouched.

### final-cta.tsx
- Nesting now **ScrollScale(0.9) > Tilt3D(max=5, glare default on, `rounded-3xl` so glare inherits radius) > panel**.
- Added **2 Float3D** glass chips inside the panel (contained by its overflow-hidden, `aria-hidden`, `pointer-events-none`, `max-sm:hidden`): QrCode chip top-left (`duration=6`, rotate 2.2) and BellRing chip bottom-right (`duration=7.5, delay=0.8`, rotate -2). Chip classes: `border-line bg-white/85 text-ink shadow-lg backdrop-blur rounded-full px-3.5 py-2 text-xs font-semibold` (hoisted to `FLOAT_CHIP_CLASS` const).
- Kept: WordReveal heading + aurora `text-brand` span, 3 trust chips (ShieldCheck/Zap/HeartHandshake), CTA Button + `openAuth('register')/openDashboard('qrs')` logic, QR visual, both microcopy lines.
- Performance: exactly 2 Float3D + 1 Tilt3D.

### footer.tsx (minimal polish only)
- Added `transition-colors` to the Terms and Privacy Policy footer buttons and the Track order button (hover transitions were missing there). Newsletter validation + `toast.success`, all link COLUMNS, Stagger entrances, TrackOrderDialog: untouched.

## Hard-rule compliance
- Light theme preserved; zero `blue-*`/`indigo-*` classes or blue/indigo hex added; only palette tokens (brand/cyan/mint/violet/coral/gold/ink/ink-soft/line/white).
- Animations limited to transform/opacity/filter (all shared primitives comply).
- `'use client'` retained at top of all four files. TypeScript strict, no `any`, no unused imports.
- Only the 4 owned files edited; no dev server/db commands run.

## Verification
- `bunx eslint <4 owned files>` → **0 problems ("OWNED FILES CLEAN")**.
- Project-wide `bun run lint` → 1 **pre-existing** error NOT in owned files: `src/components/shared/scroll-3d.tsx:161 react-hooks/set-state-in-effect` (Counter's reduced-motion `setN(value)`); file ownership forbids editing it. Flagging for the orchestrator.
- `bunx tsc --noEmit` → no errors reference any of the 4 owned files (remaining project errors are pre-existing elsewhere: examples/, api routes, scroll-3d.tsx:414, purposes.ts, etc.).
