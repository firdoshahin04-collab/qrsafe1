# Task 2-A — Amazon-style full product detail page (work record)

## Files changed (only owned files)
1. `src/components/marketing/product-detail.tsx` — CREATED (~1430 lines)
2. `src/components/marketing/product-ecosystem.tsx` — EDITED (5 minimal edits)

## Exports added
- `product-detail.tsx` (new): default export `ProductDetailPage`, plus exported types `Product` and `DetailField` (source of truth for the detail page; defined locally so there is NO import cycle with product-ecosystem).
- `product-ecosystem.tsx`: `ProductDialog` changed from private to `export function ProductDialog` (code otherwise untouched; kept reusable, and keeps every existing export intact — `ProductIcon` default export + `ProductEcosystem` unchanged for navbar.tsx).

## product-ecosystem.tsx edits (minimal, per spec)
1. Added `import ProductDetailPage from './product-detail'` (default import).
2. `const [active, setActive] = useState<Product | null>(null)` → `const [detail, setDetail] = useState<Product | null>(null)` (old small-dialog state removed since the card now opens the full page; ProductDialog code kept intact).
3. `ProductCard onSelect={() => setActive(product)}` → `onSelect={() => setDetail(product)}`.
4. Render block swapped: `{active && <ProductDialog/>}` → `{detail && <ProductDetailPage key={detail.id} product={detail} products={products} onClose={() => setDetail(null)} onOpenProduct={(p) => setDetail(p)} commerceEnabled={commerceEnabled} />}`.
5. `function ProductDialog` → `export function ProductDialog` (+ comment). NOTE: `key={detail.id}` remounts the page when a related product is opened — resets gallery/buy-box state and scrolls to top with zero effect-driven setState (avoids the `react-hooks/set-state-in-effect` rule).

## ProductDetailPage structure (product-detail.tsx)
- Full-screen overlay root: `fx-cosmos mkt-root fixed inset-0 z-[70] overflow-y-auto overscroll-contain` + own `fixed inset-0 fx-grid` backdrop. IMPORTANT: the root deliberately does NOT carry `role="dialog"` — a pre-existing globals.css rule (`html.fx-mode [role="dialog"]` / `html:not(.fx-mode) [role="dialog"]`, lines 822-836, `background ... !important`) frosts any `[role="dialog"]` with a TRANSLUCENT panel (white 0.94 / dark 0.92) which would let the marketing page ghost through. Instead the `role="dialog" aria-modal aria-label` sits on an inner `relative min-h-full` wrapper that receives the global glass treatment layered OVER the opaque fx-cosmos base. Verified both themes: no bleed-through.
- Sticky glass top bar (`glass-strong sticky top-0 z-30`): back Button (ArrowLeft, "Back to store", ref-focused on mount via 80ms timeout), breadcrumb `Home / QR Store / {Category} / {name}` (first three crumbs close the page), close X. Escape key closes (window keydown). Body scroll lock via mount/unmount effect (restores previous overflow exactly).
- Two-column (`grid gap-8 lg:grid-cols-[1.02fr_0.98fr]`, stacks on mobile gallery-first) wrapped in `Reveal3D`.
- Gallery: `flex flex-col-reverse sm:flex-row` — mobile horizontal scrollable thumb strip under the stage, `sm:` vertical rail (112px) left of the stage. 6 slides (SLIDE_LABELS): Front (real `product.image` or IllustratedTile copying ProductImage composition: TILE_ACCENTS gradient + fx-grid + icon in glass ring + QRSafe wordmark), Angled (inline `perspective(800px) rotateY(-18deg) rotateX(6deg)` + dual-hue neon shadow), QR detail (`.dk` tile, white rounded tile with `QrPattern seed=product.slug` + `scan-beam`), In the wild (`.dk` gradient + Float3D icon + feature chips), What's inside (glass packing list: 1x name, Nx Encrypted QR tags, Activation guide, Magnet-free adhesive mount), Size guide (per-category SIZE_SPECS: 30x30 mm tags, 86x54 mm cards, band sizes; dashed scale rect + width/height rulers). Thumbs = icon+label mini tiles, selected = brand ring + glow. Stage: Tilt3D(max 5, no glare) > Float3D(y5 r0.6 d9) > `group-hover:scale-105` zoom > AnimatePresence crossfade (opacity, reduced-motion aware). Prev/next 44px buttons, "n / 6" counter, dot indicators; ArrowLeft/ArrowRight keys work via section onKeyDown.
- Info column: CategoryTag + stock badge ("In stock - ships in 24-48h", appends "only N left" under 20; coral "Out of stock"; gold "Store paused" when commerceEnabled=false — passed as optional prop, default true), h1, StarRow (fractional fill clip trick) + deterministic rating (`productRating`: 4.5-4.9 from FNV hash of id) + `{120-400} verified buyer ratings`, description, glass price panel (local PriceBlock lg text-3xl + coral "{X}% off" badge + "You save ₹X - inclusive of all taxes").
- Buy box: `fx-ring glass-strong rounded-2xl` inside Float3D(y5 r0.5 d9). Delivery chips (Truck/RotateCcw/ShieldCheck exact spec copy), 3 offers (BadgePercent/Tags/Smartphone), quantity stepper + total (copied from dialog), EXACT dialog customisation form (DetailField schema, DetailInput copied verbatim with idBase="pdp"; SelectContent gets `z-[80]` so the Radix dropdown escapes the z-[70] overlay), Add to cart (outline secondary) + Buy now (plain button `fx-btn-primary`). Both: validate → addToCart(buildLine) → toast → close overlay. `handleBuyNow` replicates ProductDialog.handleBuyNow verbatim including toast description "Complete checkout from the bag icon in the top navigation." Out-of-stock + store-paused states replicated from dialog.
- Sections (all in Reveal, `glass rounded-2xl`, max-w-7xl container): "Product details" specs dl (per-category specsFor: PVC rows, EMERGENCY_CARD aluminium rows, FAMILY/CHILD/SENIOR/CUSTOM extras, Warranty + Privacy for all), "About this item" (features + 4 EXTRA_ABOUT bullets per category, written in-house), "Complete your safety kit" (buildRelated: same category first then others, 4 Stagger items, glass cards with mini tile + stars + price → onOpenProduct), "What families say" (3 Stagger review cards, 5-star rows, Indian-context copy — school bag recovery / Delhi flight bag swap / senior father in Pune, initials avatar, "Verified purchase - {city}").
- A11y: role=dialog + aria-modal + aria-label, aria-labels on every icon button, aria-pressed thumbs/dots, focus back button on mount, Escape close, keyboard gallery nav, StarRow has role=img + aria-label.

## Buy flow wiring
Same store actions as ProductDialog (`useAppStore(s => s.addToCart)`); CartLine built identically (productId/name/price/qty/icon/image/details with only filled schema values). Verified end-to-end in browser: validation errors block submit ("Full name is required", "Mobile number is required"), add-to-cart persists `qrsafe_cart` line with details payload `{fullName, phone, city}` + closes + toast, buy-now adds and closes with the nav-directed toast, cart badge updates ("Cart, 1 item" → 2).

## Bugs found & fixed during self-QA (in my file)
1. `react-hooks/set-state-in-effect` lint error from the product-swap reset effect → replaced with parent-side `key={detail.id}` remount.
2. Background ghosting: global `[role="dialog"]` `!important` glass rule in globals.css overrode `fx-cosmos` on the overlay root (computed backgroundImage "none") → restructured: opaque `fx-cosmos` root (no role) + inner `role="dialog"` wrapper that receives the glass treatment over the opaque base. Verified computed styles + VLM screenshots: no bleed-through in either theme.
3. Mobile horizontal overflow (scrollWidth 801 vs 373): the horizontal thumb strip's ~781px min-content propagated through the gallery section (grid item with default `min-width:auto`) inflating the grid track → added `min-w-0` to the gallery section (info section already had it). Verified `scrollWidth == clientWidth` on 375px viewport, rail scrolls internally.

## Lint / types / dev server
- `bun run lint` (full repo): 0 errors, 0 warnings.
- `bunx tsc --noEmit`: no errors in my two files (remaining repo errors are pre-existing in unowned files: api routes, page.tsx, scroll-3d.tsx, purposes.ts, examples).
- dev.log: `✓ Compiled`, `GET / 200`, `/api/public/products 200`.

## Verification (agent-browser + VLM)
- Desktop 1440 light + night: overlay covers site, top bar/breadcrumb/gallery rail/buy box correct (VLM: "No concrete defects found" on night).
- Mobile 375: stacks gallery-first, strip scrolls, no horizontal overflow.
- Flows: slide switching (counter 6/6), related-product swap (aria-label changed + overlay scrollTop 0), validation, add-to-cart, buy-now, Escape close + body overflow restored.

## Continuation pass (re-verification after later agent work on the repo)
No code changes were needed — both owned files were found complete and integrated (1436-line product-detail.tsx, no TODOs/partials; all 5 product-ecosystem.tsx edits intact at lines 60 / 296 / 429 / 439-448 / 581). Re-ran the full gate + live browser QA:
- `bun run lint` (full repo) -> exit 0, zero errors/warnings.
- `bunx tsc --noEmit` -> zero errors in product-detail.tsx / product-ecosystem.tsx (18 pre-existing errors remain in unowned files: api routes, page.tsx, scroll-3d.tsx, purposes.ts, examples).
- agent-browser against dev server: card click mounts overlay (`aria-label` + `aria-modal`, sticky top bar, fx-ring buy box, 6 thumbs + 6 dots `aria-pressed`); empty submit blocks with "Owner name is required" + "Mobile number is required"; filled submit -> `qrsafe_cart` line ("Cart, 1 item"), toast, overlay closes, body overflow restored; gallery next -> thumb 2 `aria-pressed` ("Angled view"); related-product click swaps page (aria-label "QR Smart Keychain - product details", scroller scrollTop 0); Escape closes with overflow restored; zero browser page errors; dev.log clean (`GET / 200`, `/api/public/products 200`).
