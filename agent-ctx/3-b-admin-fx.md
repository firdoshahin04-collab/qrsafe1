# Task 3-b — FX upgrade: admin login + all 13 admin views (agent-3b)

## Files changed (owned files only: login.tsx + src/components/admin/views/*)

### 1. src/components/admin/login.tsx — STRONGEST treatment (7 FX elements)
- Imports added: `Reveal, Reveal3D, RevealSide` from `@/components/shared/reveal`, `FloatingOrbs` from `@/components/shared/app-fx`.
- Brand/security panel (left, desktop):
  - Grid backdrop decoration wrapped in `<Reveal className="pointer-events-none absolute inset-0" delay={0.1} y={0}>` (pure fade, wrapper positioned absolute so flex layout of the panel is untouched — wrapper stays out of flow).
  - `<FloatingOrbs count={6} />` added after the backdrop (panel is already `relative overflow-hidden`, zero class changes).
  - Brand/logo block wrapped in `<RevealSide direction="left" delay={0.05} distance={40}>`.
  - Headline block ("control room…") wrapped in `<Reveal3D delay={0.2} lift={44} amount={10}>`.
  - Footer legal line wrapped in `<Reveal delay={0.45} y={10}>`.
  - Flex layout preserved: exactly 3 in-flow children before and after (brand / headline / footer); decoration + orbs are absolute.
- Form panel (right):
  - Login card wrapped in `<Reveal3D lift={80} amount={20} delay={0.15}>` (mission-specified props).
  - `<FloatingOrbs count={6} />` added as first child of the card container. Card container was not relative, so per the mission pattern I added `relative` to the existing card className (`"w-full max-w-sm"` → `"relative w-full max-w-sm"`) — the only existing-class modification, explicitly sanctioned by the mission ("add relative to the existing card className").
- NOT touched: form logic, validation, submit handlers, MFA flow, state, the forgot-password Dialog (rule 5), InlineError component.

### 2. src/components/admin/views/overview.tsx (3 wrappers)
- Audit-chain badge wrapped in `<Reveal delay={0.25} y={10}>` (sibling of AdminPageHeader — header itself untouched).
- "Monthly scans" section → `<Reveal3D delay={0.08} lift={40} amount={10}>`.
- "Recent administrator actions" section → `<Reveal3D delay={0.2} lift={40} amount={10}>` (staggered pair in the lg:grid-cols-2 grid; wrappers become the grid items).
- Stat grid deliberately left alone: MetricCard already self-animates (motion entry + built-in `Tilt3D max={6}` — verified in shared/metric-card.tsx), per "stat grids leave to MetricCard self-animation". Extra Tilt3D on the cards was skipped for the same reason (would nest two tilts).

### 3-10. Data table views (table container → Reveal, toolbar → RevealSide left, banner/panels → Reveal)
- customers.tsx (4): privacy banner `Reveal(0.05,y12)`; toolbar `RevealSide left(0.1,48)`; desktop table container `Reveal(0.15,y20)`; mobile card list `Reveal(0.15,y20)`. ReasonDialog untouched.
- qrs.tsx (3): toolbar `RevealSide left(0.08,48)`; desktop table `Reveal(0.12,y20)`; mobile list `Reveal(0.12,y20)`. ReasonDialog untouched.
- orders.tsx (3): filter toolbar `RevealSide left(0.08,48)`; desktop table `Reveal(0.12,y18)`; mobile list `Reveal(0.12,y18)`. Order detail Sheet + all dialogs untouched.
- payments.tsx (3): ledger filter toolbar `RevealSide left(0.08,48)`; desktop table `Reveal(0.12,y18)`; mobile list `Reveal(0.12,y18)`. Metric stat grid left to MetricCard self-animation (same rationale as overview). Action Dialog untouched.
- audit-logs.tsx (3): chain-integrity banner `Reveal(0.05,y12)`; search/filter toolbar `RevealSide left(0.1,48)`; log table container `Reveal(0.15,y18)`. Expanded-row `<tr>` content untouched (rule 4 — Reveal wraps the container div, never table internals).
- products.tsx (1): table container `Reveal(0.1,y18)`. File is dialog-heavy (create/edit + confirm dialogs); the only non-dialog content is the header (untouchable) + table, so 1 wrapper is the correct light touch.
- inventory.tsx (2): stock tabs toolbar `RevealSide left(0.08,44)`; table container `Reveal(0.12,y18)`. Pre-existing MetricCard stagger motion grid left untouched (self-animating). Restock Dialog untouched.
- staff.tsx (2): staff table container `Reveal(0.1,y18)`; role permission matrix `Collapsible` wrapped in `Reveal(0.18,y18)` (wrap is outside Collapsible, so collapse behavior untouched). All 5 dialogs untouched.

### 11-14. Panel views (Reveal3D / RevealSide alternating)
- analytics.tsx (4): "Scan trends" → `RevealSide left(0.08,56)`; "Signup trends" → `RevealSide right(0.16,56)`; "Orders by status" → `Reveal3D(0.12)`; "Top QR categories" → `Reveal3D(0.22)`. MetricCard stat grid left to self-animation.
- security.tsx (2): event feed panel → `RevealSide left(0.06,56)`; abuse reports panel → `RevealSide right(0.16,56)` (matches the xl:grid-cols-[1fr_380px] split).
- settings.tsx (4): read-only notice → `Reveal(0.05,y12)`; Website / Access control / System sections → `Reveal3D` with delays 0.08/0.18/0.28. Conditional `border-warn` class on System section preserved on inner element.
- support.tsx (2): status filter pill row → `RevealSide left(0.05,48)`; ticket-list+thread grid → `Reveal3D(0.12, lift34, amount10)` (whole-grid wrap chosen over per-column wraps to avoid duplicating the mobile `hidden lg:block` visibility classes on wrappers).

## Rules compliance
- Zero changes to state/hooks, API calls, handlers, props, conditionals, exports, data mapping, keys, permission checks. Only added import lines + wrapper elements (plus the single mission-sanctioned `relative` on the login card).
- No motion components inside any `<table>`; only table containers wrapped.
- Nothing inside Dialog/Sheet/AlertDialog content wrapped.
- AdminPageHeader / kit.tsx / shell.tsx / admin-app.tsx / context.tsx untouched.
- All wrappers keep original classNames on the inner element (wrap outside).
- All FX degrade under prefers-reduced-motion (primitives handle it); FloatingOrbs returns null and Reveal family renders static.

## Verification
- `timeout 150 bun run lint` → PASS, 0 problems, 0 warnings.
- `bunx tsc --noEmit` → 0 errors in `src/components/admin/**` (remaining project errors are pre-existing, outside my file scope: api routes, examples/, shared/scroll-3d.tsx, lib/purposes.ts — not touched per task rules).
- Note: one mid-edit mistake (missing `</Reveal3D>` between the two analytics panels) was caught and fixed immediately before lint.

## Skipped deliberately (with reason)
- Tilt3D on overview quick-action/Metric cards: MetricCard primitive already embeds Tilt3D(max=6) + entry animation; nesting another tilt would double-transform on hover.
- Stat grids in payments/analytics Reveal3D wraps: same MetricCard self-animation rationale.
- FloatingOrbs in views: reserved for the login hero per mission pattern; views already have PageTransition + section reveals.
