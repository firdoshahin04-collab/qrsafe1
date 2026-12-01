# Task 3-c — Scan Experience + Auth Panel 3D Glass Treatment

## Scope
1. `src/components/scan/scan-experience.tsx` — 3D glass treatment on the public scan page.
2. `src/components/marketing/auth-panel.tsx` — sign-in/register panel FX.
3. Marketing boost: `hero-scene.tsx`, `testimonials.tsx`, `final-cta.tsx`.

## Changes (wrappers only, zero logic touched)

### scan-experience.tsx
- Import added: `Reveal3D, Stagger, StaggerItem, Tilt3D` from `@/components/shared/reveal`.
- `StateBody` card wrapped in `<Reveal3D className="w-full max-w-sm">` (className on wrapper keeps the original flex-item sizing identical).
- `FinderBody` idle panel (`space-y-5`) wrapped in `<Reveal3D>`.
- QR identity hero block (`PurposeChip` + title + subtitle) wrapped in `<Tilt3D max={5}>`.
- Owner-contact actions ("Report Found Item" / "Message Owner Securely") wrapped in `<Stagger>` (outside the existing `space-y-2.5 pt-1` div) with each button in `<StaggerItem>`.
- `SuccessCard` inner content wrapped in `<Reveal3D className="flex flex-col items-center">`.
- `EmergencyBody` main panel wrapped in `<Reveal3D>`.
- Untouched: token fetching (`useApi`), all state (`mode`, forms), `ReportForm` / `MessageForm` / `ContactCard` / `ScanHeader` / API calls / strings (en+hi) / handlers.

### auth-panel.tsx
- Imports added: `Reveal3D, Stagger, StaggerItem` (reveal), `FloatingOrbs` (app-fx).
- Glass-strong auth card wrapped in `<Reveal3D lift={70} className="relative">` with `<FloatingOrbs count={5} />` inside (orbs are absolute; the Reveal3D motion child's willChange/filter scopes them to the card bounds).
- Form fields staggered lightly in all three forms (`SignInForm`, `RegisterForm`, `ResetForm`): each `<form>` (className/submit handler unchanged) wrapped in `<Stagger>`, each field block in `<StaggerItem>`. Register consent checkbox label also staggered. `formError` blocks + submit `Button` left unwrapped (errors/buttons render immediately).
- Untouched: all `useState`, validation (`EMAIL_RE`, length checks), `apiPost` calls, `storeSessionToken`, `setUser`, `navigate`, toast calls, demo-fill logic in `DemoHint`.

### hero-scene.tsx
- QR tag card was ALREADY inside `<Float3D y={6} rotate={1.2} duration={7}>` — skipped (redundant).
- Added ONE `<Float3D y={8} rotate={1.2} duration={8}>` around the phone/device mockup (nested inside the existing scroll-parallax + rotate motion wrappers; composes cleanly). Ambient rings/glow/shadow left untouched.

### testimonials.tsx
- Cards were animated (Tilt3D mouse tilt inside Marquee3D) but had NO scroll-in animation and no Flip3D anywhere — added.
- Import added: `Flip3D`. Both `TOP_ROW` / `BOTTOM_ROW` maps now wrap `TestimonialCard` in `<Flip3D key={t.name} delay={i * 0.08}>` (keys preserved, moved to wrapper root as React requires; `TestimonialCard` signature untouched).

### final-cta.tsx
- File already used `Reveal3D` but only on the inner QR badge, NOT the CTA panel — added.
- `<Tilt3D max={4}>` CTA panel now wrapped in `<Reveal3D lift={60}>` inside the existing `<ScrollScale from={0.92}>`. No import change needed (Reveal3D already imported). Inner content only re-indented.

## Verification
- `cd /home/z/my-project && timeout 150 bun run lint` → clean (eslint ., no errors, no warnings).
- `bunx tsc --noEmit` → zero errors in the five edited files (pre-existing errors elsewhere: api routes, lib/purposes.ts, examples/, skills/ — untouched, out of scope).

## Checked-but-skipped marketing files (already heavily FX'd / out of scope)
- DO-NOT-TOUCH list respected: `navbar.tsx`, `theme-toggle.tsx`, `footer.tsx` (has Stagger/Reveal), `mobile-signup-bar.tsx`, `marketing-site.tsx`.
- Other candidates verified already animated via grep — no additions made (conservative): `hero.tsx` (Tilt3D/Float3D/Orbit3D/Marquee3D/ScrollZoom), `lost-found.tsx` (Tilt3D/Float3D/ScrollRotate/ScrollZoom/ClipReveal/ScrollScale/Stagger), `family-safety.tsx` (Tilt3D/Float3D/Orbit3D/ClipReveal/ScrollScale/Stagger), `how-it-works.tsx` (Reveal3D/Tilt3D/PerspectiveGrid/ScrollRotate/Stagger), `trust-security.tsx` (Tilt3D/Float3D/Orbit3D/ScrollStack/PerspectiveGrid), `product-ecosystem.tsx` (Reveal3D/Tilt3D/Float3D/PerspectiveGrid/Counter/Stagger), `privacy-demo.tsx` (Tilt3D/Float3D/Orbit3D/ScrollZoom/ScrollScale/Stagger), `faq-support.tsx` (Reveal3D/ScrollRotate/Stagger), `signup-banner.tsx` (Tilt3D/Float3D/Orbit3D/ScrollScale/Stagger).
