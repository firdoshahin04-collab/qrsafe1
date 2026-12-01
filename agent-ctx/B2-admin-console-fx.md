# Task B2 — Admin Console FX Upgrade (liquid-glass identity)

## Summary
Upgraded the entire admin console (kit + shell + login + all 13 views) to the site's
3D glass "FX" design language using ONLY the shared FX toolkit (`@/components/shared/reveal`,
`scroll-3d`, `app-fx`) and the existing CSS design system classes. No API/logic changes;
all functionality (audit logs, permissions, product CRUD, dialogs, filters) preserved.

## Files changed
- `src/components/admin/kit.tsx`
  - `AdminPageHeader`: replaced custom framer-motion entrance that animated
    `filter: blur(4px)` (perf violation) with toolkit `Reveal3D` + `RevealSide`
    for the actions cluster (transform/opacity only). Kept shimmer underline.
  - `LoadError`: panels now `liquid-glass` with `glass-chip` icon discs (+`neon-teal`
    on the permission-denied state); Retry is a `liquid-btn liquid-btn-ghost`.
  - `ConfirmDialog`: confirm → `liquid-btn liquid-btn-primary` (destructive keeps red);
    cancel → `liquid-btn liquid-btn-ghost`.
  - `ReasonDialog`: same liquid button treatment.
- `src/components/admin/login.tsx`
  - Sign-in card is now a premium `liquid-glass rounded-3xl` panel (Reveal3D entrance kept),
    floating `Orbit3D` rings behind the card (440px, opacity-40) + a small Orbit3D garnish
    behind the brand pitch (300px, opacity-30).
  - "Protected area" chip → `liquid-chip`.
  - Submit/verify → `liquid-btn liquid-btn-primary`; back/close → `liquid-btn liquid-btn-ghost`.
  - Forgot-password dialog buttons liquid as well.
- `src/components/admin/shell.tsx`
  - Sticky top bar: added `fx-divider` neon gradient hairline under the bar;
    role badge → `liquid-chip`. (Sidebar keeps its dark glass + FloatingOrbs.)
- `src/components/admin/admin-app.tsx`
  - Session-checking screen: added slow `Orbit3D` (3 rings) behind the spinner — exclusive threshold feel.
- `src/components/admin/context.tsx` — intentionally unchanged (pure React context, no UI).
- Views:
  - `overview.tsx`: audit-chain badge → `liquid-chip` (+neon-teal when verified); metric grid
    wrapped in `Stagger` (marks FX scope so MetricCard's own entrance + AutoFx never double-animate);
    chart + recent-actions panels → `liquid-glass`; recent-actions header got Float3D glass-chip icon.
  - `customers.tsx`, `qrs.tsx`, `orders.tsx`, `payments.tsx`, `audit-logs.tsx`: filter/search
    toolbars → `glass-chip` rows; desktop table containers → `liquid-glass` (tables keep theme
    tokens, thead/tbody remaps intact); mobile cards → `glass-hover` (+ Stagger for payments list).
  - `orders.tsx`: sheet shipping/tracking/payment blocks → `liquid-glass`; "Advance status",
    "Mark paid", "Save tracking" → `liquid-btn liquid-btn-primary`; cancels → ghost.
  - `inventory.tsx`: replaced hand-rolled motion stagger with toolkit `Stagger`+`StaggerItem`
    (also gives AutoFx scope-off); table → `liquid-glass`; restock dialog buttons liquid.
  - `payments.tsx`: "Confirm payment" → liquid primary; refund confirm keeps warn styling.
  - `analytics.tsx`: 4 chart/section panels → `liquid-glass`; metric grid → Stagger;
    Signups/Recovery-cases values now use `Counter` count-ups.
  - `audit-logs.tsx`: chain-integrity banner → `liquid-glass`; toolbar → glass-chip row.
  - `security.tsx`: event feed → `liquid-glass rounded-xl`; weekly-fail chips → `liquid-chip`;
    abuse-report cards → Stagger + glass-hover.
  - `settings.tsx`: 3 setting sections → `liquid-glass` panels; save buttons → liquid primary.
  - `staff.tsx`: table → `liquid-glass`; "Add staff" → liquid primary; all three dialog
    footers liquid; permission-matrix cards → Stagger cascade.
  - `support.tsx`: inactive filter pills → `liquid-chip` (active keeps mint token);
    thread panel → `liquid-glass`; ticket cards → glass-hover; "Send reply" → liquid primary.
  - `products.tsx`: "New product"/"Create first product" → liquid primary; table → liquid-glass;
    photos + features sections → `glass-chip` panels; customisation collapsible → `glass-chip`;
    gallery thumbnails cascade with `Stagger`/`StaggerItem`; dialog footer liquid.

## Performance compliance
- Zero framer-motion animations of `filter`/`background`/`box-shadow` in admin (grep-verified;
  the one `filter: blur` entrance in kit.tsx was removed).
- All durations ≤ 0.55s; stagger steps 0.04–0.06; Float3D only on small decorative chips.
- No new backdrop-filter classes — only existing design-system classes used.

## Double-animation avoidance
Every toolkit wrapper (`Reveal/Reveal3D/RevealSide/Stagger`) marks `data-fxa-scope="off"`,
so the AutoFx engine skips surfaces inside them. MetricCard grids are now inside Stagger
scopes, preventing the AutoFx engine from also animating their inner `.bg-card`.

## Validation
- `bun run lint` → exit 0, no errors/warnings.
- `bunx tsc --noEmit` → no errors in `src/components/admin/**` (remaining pre-existing
  errors are all outside this task's scope: api routes, marketing, lib, examples).
- Dev log shows clean compiles (`✓ Compiled`), no runtime errors.

## Intentionally skipped
- `context.tsx` (no UI surface).
- Marketing/dashboard/scan/shared components (out of scope) — notably `MetricCard` and
  `auto-fx` themselves were NOT edited; scope-off wrappers handle the overlap.
- Row-level table action buttons kept as ghost/outline (liquid primary reserved for
  dialog confirms + main CTAs) to avoid neon noise in dense tables — the actual
  status-change confirm buttons ARE liquid primary.
- System settings panel: dropped the old conditional `border-warn/50` (unlayered
  liquid-glass border would win anyway); the amber maintenance toggle row carries the signal.
