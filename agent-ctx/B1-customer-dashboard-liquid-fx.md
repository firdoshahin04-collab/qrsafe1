# Task B1 — Liquid-glass "FX" polish pass over the customer dashboard (agent-B1)

Scope honoured: only `src/components/dashboard/ui.tsx` (untouched — not needed), `views/*.tsx` and `shell.tsx` (3 surgical class swaps). No admin/**, marketing/**, shared/**, api/**, prisma, store files touched. No API / route / logic changes — every handler, fetch, dialog and state bit is byte-identical; only classNames, wrappers and presentational components changed. No new `any`, no test code, no dev-server/build/agent-browser runs.

## Key design decisions

- **`.glass*` raw classes deliberately NOT used for surfaces in views.** Their light-mode retarget is scoped to `.mkt-root` (globals.css L688-691) and the dashboard is not inside `.mkt-root`; raw `.glass` on a light background renders as a near-invisible surface with a heavy dark shadow (2-B hit the same wall). Instead the glass language is delivered through the classes that ARE globally light/night themed: `.liquid-glass`, `.liquid-btn(-primary/-ghost)`, `.liquid-chip`, `.fx-tile`, `.fx-ring` — all have `html:not(.fx-mode)` retargets outside `.mkt-root`.
- **Performance guardrails kept:** transform/opacity only; durations ≤ 0.6s (one-off); stagger steps ≤ 0.09 for spring cascades, Stagger steps ≤ 0.12; no new backdrop-filter classes; no `filter: 'blur(...)'` animations (the old overview hero `filter blur` entrance was REMOVED). Infinite-animation budget: overview hero = 1 (liquid-drift; removed FloatingOrbs×6 + avatar rotateY loop to pay for it); journey dialog = truck bob + rail shine (existing); tiles use `.liquid-chip`/`.fx-tile` (zero infinite loops). Stat tiles use `.liquid-glass` per mission (4 small drift layers, 14s, composited transform) — the one intentional spend, offset by the hero cleanup.
- **Buttons keep their shadcn `variant`/`size` props**; only classNames added. `.liquid-btn*` unlayered CSS correctly overrides layered utility bg/border in both themes; ghost is auto-dark-text in light theme.

## Per-file changes

### 1. views/overview.tsx (flagship)
- Welcome banner: `fx-aurora bg-card` + blur blobs + FloatingOrbs(6) + avatar rotateY loop → **`liquid-glass rounded-3xl`** panel (one-shot 3D entrance kept, `filter` removed). CTA "New QR identity" → `liquid-btn liquid-btn-primary`.
- Stat tiles: **MetricCard grid replaced with bespoke liquid-glass tiles** (mission §5): Stagger + StaggerItem > Tilt3D(max 6) > `<button class="liquid-glass">` with Counter count-up (scroll-3d), tone-mapped icon chips (STAT_TONES), Skeleton while loading, onClick nav preserved (keyboard/role/aria kept via real `<button>`).
- Quick actions: tiles upgraded `bg-card border-line` → **`fx-tile liquid-chip`** (glass launchpad, fx-tile hover glow intact).
- Active-recovery pills → `liquid-chip`. Status breakdown numbers → Counter (3×).

### 2. views/orders.tsx (the centerpiece — enhance pass on 2-B's tracker)
- **Truck**: bounce-loop motion.span replaced by one-shot spring pop + **`Float3D y={3} rotate={3}`** glide-bob (fx-truck-glow/neon-teal badge unchanged).
- **Stage meta chips** (%, last update, ETA) → **`liquid-chip`** glass pills.
- **Future journey nodes** → `liquid-chip` glass chips (done nodes keep teal `fx-node-glow` gradient, current keeps Orbit3D halo + ping).
- **FlightLog**: Stagger + scaleY rail variants → **RevealSide alternating left/right** per event row (distance 26, delay capped 0.3), static gradient rails. Removed dead LOG_LINE_VARIANTS.
- TrackDialog summary strip → `liquid-glass`; order totals (card + dialog) → **`Counter prefix="Rs "`**.
- Liquid buttons: Track (primary), Request refund / Refresh / dialog Close / Cancel (ghost), File refund request (primary).

### 3. shell.tsx (light-touch liquid polish only)
- Top-bar search Input → `liquid-chip` pill; mobile quick-pill rail inactive pills → `liquid-chip`; user-menu chip → `liquid-chip`. Sidebar/topbar surfaces untouched (already backdrop-blur glass).

### 4. views/qrs.tsx
- Liquid buttons: Create QR (header + empty state) primary; Clear filters, bulk Pause/Activate/Move/Clear selection, Add another contact, Download SVG, Preview scan page, wizard Cancel/Back → ghost; Download PNG, wizard Done/Continue/Generate → primary.

### 5. views/items.tsx / family.tsx / collections.tsx / emergency.tsx
- Header CTAs + empty-state CTAs → liquid-btn-primary ("Add item", "Add member", "New collection", "Create profile" + first-item/member/collection/profile variants). Dialog footers: submit → primary, Cancel → ghost (items/family/collections/emergency).

### 6. views/support.tsx / security.tsx / settings.tsx / privacy.tsx / notifications.tsx
- Support: New ticket / Open a ticket / Send / Create ticket → primary; Cancel → ghost.
- Security: Revoke all sessions + per-session Revoke → ghost; Change password → primary.
- Settings: Save profile → primary (Light/Dark theme toggles deliberately left as-is — they are state toggles, not CTAs).
- Privacy: Export my data → ghost; **destructive "Delete account" intentionally NOT liquid** (danger semantics preserved).
- Notifications: Mark all read → ghost.

### 7. views/insights.tsx / lost-found.tsx / recovery.tsx / messages.tsx
- Insights: 4 MetricCard values → Counter; Refresh all / Download .ics / Create key / Add endpoint / New rule triggers → ghost; CSV Import submit + 3 dialog creates + 2 "I saved it" → primary; Cancels → ghost.
- Lost & found: 4 counts → Counter; Refresh / Mark recovered / Open case → ghost.
- Recovery: 4 counts → Counter.
- Messages: conversation Card → **`liquid-glass`** (keeps FloatingOrbs + Float3D chip); Refresh → ghost.

### 8. views/case-detail.tsx / qr-detail.tsx / preview-dialog.tsx
- Case-detail: Apply status / Send / Generate handover code / dialog Done → primary; Mark recovered / Generate-new-code (2) / Verify → ghost.
- QR-detail: Activate → primary; Pause → ghost; PNG download → primary; SVG → ghost; Add key-value pair → ghost; Save changes / Save public profile / Save permissions → primary.
- Preview-dialog: Close preview + OpenPreviewButton (default + caller className merged via cn) → ghost; added `cn` import.

### ui.tsx — intentionally untouched
Chip/StatusBadge already carry glass sheens (`backdrop-blur-sm` + inset highlight) and tone colors would be destroyed by liquid-chip overrides; PageHeader already animates; no changes needed.

## Verification
- `bun run lint` → exit 0, 0 errors, 0 warnings.
- `bunx tsc --noEmit` → **0 errors in `src/components/dashboard/**`** (remaining project errors are pre-existing in api routes / examples / skills / marketing / shared/scroll-3d / lib/purposes / app/page.tsx — outside my scope).
- dev.log → repeated `✓ Compiled` + 200s after edits, no runtime errors.
- Responsive classes untouched everywhere (`grid-cols-*`, `sm:/md:/xl:` preserved); h-full chains preserved in card grids.

## Intentionally skipped / notes
- Journey node entrance kept as the existing spring cascade (0.09s/node) rather than literal `Stagger` wrapper — it already is a staggered pop-in and re-converting would fight 2-B's fill/truck choreography; enhanced visually instead (liquid-chip future nodes).
- Emergency maintenance-style warning strips (items orange panel, cancelled/red panels) kept semantic warning colors — not glassified.
- Card-level small ghost/icon buttons (Edit, Trash, View-all, back-navigation) left as shadcn ghosts to avoid pill-noise on tiny controls.
- scans.tsx got no new wrappers (already Reveal3D×2; PageHeader description is a string so Counter can't be embedded without restructuring).
- `.glass-hover` not added to plain Cards: hover-glow on non-interactive lists adds cost without affordance; glass presence delivered via liquid panels + chips instead.
