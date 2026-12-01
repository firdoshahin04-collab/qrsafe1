# Task 2-C — FX density pass: admin views + dashboard qrs/messages/items/family

Agent: 2-C. Scope: ONLY the 9 files listed in the mission. Zero data-logic changes; all wrappers are additive presentational elements around existing JSX. Every Dialog / Sheet / AlertDialog / ReasonDialog / ConfirmDialog / wizard body untouched. Followed conventions from agent-ctx (3-a, 3-b) and `dashboard/views/overview.tsx`.

Shared conventions used: `glass-chip neon-teal rounded-xl text-brand` floating icon chip via `Float3D y={6}` (hidden on xs via `hidden sm:block` to avoid crowding mobile toolbars); `Reveal y={14}` on skeleton/empty states; Stagger with keys moved to the outermost mapped element where the map child changed.

## Per-file additions

### 1. src/components/admin/views/products.tsx (biggest treatment)
- NEW 3D glass stat strip under the page header (rendered only when `!loading && !error`): Reveal3D panel with `fx-aurora relative overflow-hidden rounded-2xl bg-card`, FloatingOrbs count=4 opacity-50, Float3D glass icon chip (Boxes), raw `motion.span` underline scaleX 0->1 origin-left `from-brand to-cyan` with `reduce ? false : ...` guard (reduce via `useReducedMotion`), Stagger grid-cols-3 of 3 tiles (Listed / Active / Disabled) each StaggerItem > Tilt3D max=7 > `fx-tile` div, Counter on all three numbers, `fx-ring` on the Active tile (the most important KPI).
- TableSkeleton / LoadError / EmptyState each wrapped in Reveal y=14.
- Table container: existing `Reveal(0.1,y18)` upgraded to `Reveal3D(0.1, lift 44, amount 12)` (no motion inside `<table>`).
- Imports added: motion/useReducedMotion (framer), Boxes (lucide), EASE_OUT/Reveal3D/Stagger/StaggerItem/Tilt3D (reveal), Counter/Float3D (scroll-3d), FloatingOrbs (app-fx). All dialogs + ConfirmDialog untouched.

### 2. src/components/admin/views/overview.tsx
- Counter passed as MetricCard `value` ReactNode for all 10 KPIs (MetricCard already accepts ReactNode; trivially applicable per mission rule 6).
- `fx-ring h-full rounded-xl` wrapper around the single most important KPI ("QR identities" MetricCard).
- "Monthly scans" section: className += `relative overflow-hidden`, FloatingOrbs count=4 opacity-50, Float3D glass chip (Activity) beside the h3, BarChart `h-48` block wrapped in `PerspectiveGrid tilt={10}`.
- "Recent administrator actions" list: `Stagger(step 0.06, firstDelay 0.1)` around the `<ul>`; each row's flex classes moved from `<li>` to a StaggerItem div INSIDE the li (keeps ul/li semantics + valid HTML, variants propagate via motion context).
- Loading skeleton grids wrapped in Reveal (two sites).

### 3-5. admin/views/orders.tsx / qrs.tsx / customers.tsx (same pattern each)
- Float3D glass-chip (Truck / QrCode / ShieldPlus) appended to the filter toolbar (already RevealSide'd by 3-b).
- TableSkeleton / LoadError / EmptyState wrapped in Reveal y=14.
- Desktop table container: className += `relative`, FloatingOrbs count=4 opacity-50 as first child (orbs sit above panel bg, below table content; container already overflow-hidden).
- Mobile card list: outer Reveal replaced by `Stagger className="space-y-2.5 md:hidden"` + StaggerItem per card (keys moved to StaggerItem); inner card markup byte-identical.
- Pager wrapped in Reveal delay=0.18 y=10.
- Sheet (orders), ReasonDialogs, ConfirmDialogs, all filter state/handlers untouched.

### 6. src/components/dashboard/views/qrs.tsx
- Float3D glass-chip (Sparkles) added as first child of PageHeader actions slot, before the Create QR button.
- Filters row wrapped in `RevealSide direction="left" delay=0.05 distance=44` (wrap outside; `mb-5` preserved on inner div).
- ListSkeleton + EmptyState wrapped in Reveal y=14 (ErrorPanel left functional).
- Each QR card: `Tilt3D max={5} className="h-full rounded-xl"` inserted between StaggerItem and Card (Card also gained `h-full`); checkbox/dropdown/button interactivity unaffected (tilt is transform-only, glare pointer-events-none).

### 7. src/components/dashboard/views/messages.tsx
- Conversation Card: className += `relative overflow-hidden`, FloatingOrbs count=4 opacity-50, Float3D glass-chip (MessagesSquare) absolute right-5 top-5 (avoids fighting CardHeader's grid layout).
- Thread list: Stagger(step 0.06) around the `<ul divide-y>`; StaggerItem div inside each li wrapping the row button (HTML valid, divide-y still on ul).
- ListSkeleton + EmptyState wrapped in Reveal y=14.

### 8. src/components/dashboard/views/items.tsx
- Maintenance-due panel (the view's hero strip): className += `relative overflow-hidden`, FloatingOrbs count=4 opacity-50, Float3D glass-chip (CalendarClock) pushed right via `ml-auto` inside the h2 flex row.
- Item cards: `Tilt3D max={5} className="h-full rounded-xl"` between StaggerItem and Card (Card gained h-full); state Select/buttons unaffected.
- ListSkeleton + EmptyState wrapped in Reveal y=14.
- ItemFormDialog + transfers Dialog untouched.

### 9. src/components/dashboard/views/family.tsx
- Float3D glass-chip (UsersRound) in PageHeader actions slot before Add member button.
- ListSkeleton + EmptyState wrapped in Reveal y=14.
- Member cards: `Tilt3D max={5} className="h-full rounded-xl"` between StaggerItem and Card (Card gained h-full).
- MemberFormDialog + remove AlertDialog untouched.

## Deliberate decisions
- AdminPageHeader / dashboard PageHeader NOT re-wrapped in Reveal3D: both kit headers already self-animate (rotateX entry + animated gradient underline with shimmer), wrapping would double-animate. The mission's "underline + glass chip" header treatment is satisfied by the kit underline + the Float3D chips added per view.
- FloatingOrbs hosts per view: products = new stat strip; admin overview = chart panel; orders/qrs/customers (admin) = desktop table panel; messages = conversation card; items = maintenance panel; dashboard qrs / family = no panel exists (grid-only views), skipped to avoid inventing layout-changing DOM.
- fx-ring only where a clear "most important KPI" exists (products Active tile, admin overview QR identities card); no KPI cards in the other views.
- No `<tr>`/motion inside any `<table>` (rule 3): tables stay in container-level Reveal/Reveal3D; only simple-DOM mobile cards / ul rows / grid cards are staggered.
- All colors via existing semantic tokens/utilities (text-ink, text-ink-soft, bg-muted/40, bg-card, text-brand, text-brand-strong, border-line, bg-accent/40, glass-chip, fx-tile, fx-ring, fx-aurora, neon-teal); no raw glass/.glass used in admin (its un-overridden dark styling would break light theme).
- Layout integrity kept via h-full chains (StaggerItem h-full > Tilt3D h-full > Card/div h-full); grid/flex classes on originals preserved.
- Reduced motion: primitives self-degrade; the one raw motion.span (products underline) uses `initial={reduce ? false : {scaleX:0}}` + reduce-guarded transition delay, matching dashboard overview conventions. Global CSS reduced-motion block also neutralizes fx-aurora/fx-tile CSS animations.

## Verification
- `bunx tsc --noEmit`: zero errors in all 9 owned files.
- `timeout 150 bun run lint` from /home/z/my-project: PASS, 0 problems, 0 warnings.
- dev.log: server compiles and serves 200s, no runtime errors after edits.
- Files touched: exactly the 9 owned files. No shells, no shared components, no dashboard/orders.tsx.
