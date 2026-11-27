# RESH — Development Log

Premium fragrance e-commerce for RESH (Abuja, Nigeria).
This file tracks progress, setup, architecture decisions and outstanding work.

---

## Status

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation: Next.js, Tailwind, shadcn/ui, design tokens, fonts, Supabase clients, structure | ✅ Done |
| 2 | Storefront UI: home, nav, footer, shop, product cards, product page, collections | ✅ Done (demo data) |
| 3 | Database: migrations, RLS, auth, connect storefront to Supabase | ✅ Done |
| 4 | Cart, variants, wishlist, checkout, discounts, order creation | ✅ Done |
| 5 | Paystack, Flutterwave, bank transfer, pay on delivery, WhatsApp ordering | ⏳ Next |
| 6 | Admin dashboard | — |
| 7 | Testing, hardening, Vercel + Supabase deployment | — |

### Phase 1 — what was done
- Next.js **16.4.6** (App Router, TypeScript, Turbopack), React 19.3, Tailwind CSS v4.3, shadcn/ui (Radix, "nova" preset).
- Fonts: **Cormorant Garamond** (headings) + **Inter** (body) via `next/font` (self-hosted, no layout shift).
- Brand tokens in `src/app/globals.css`; shadcn's semantic variables mapped onto the palette.
- Supabase clients: user-session (`server.ts`), browser, cookie-less public (cacheable), service-role (`admin.ts`, server-only).
- `src/proxy.ts`: refreshes auth sessions on account/admin/checkout routes; optimistic redirect only.
- Validated env access (`lib/env.ts`, server-only `lib/env.server.ts`), `.env.example`.
- Helpers: `lib/money.ts` (integer minor units), `lib/whatsapp.ts` (correctly encoded `wa.me` links).
- Security headers (HSTS, nosniff, frame-deny, referrer, permissions) in `next.config.ts`.
- `supabase init` (CLI config in `supabase/`).
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` all pass; production server serves the holding page with the security headers.

### Phase 1 — how to check it yourself
```bash
npm install
npm run dev        # http://localhost:3000 — holding page with type + palette
```
The WhatsApp button should open a chat with +234 813 712 3400 and a prefilled message.

### Phase 2 — what was done
**Pages** (route group `src/app/(store)` shares header, footer, WhatsApp button and bag drawer):
- `/` homepage — announcement bar, editorial hero, featured collections, best sellers, new arrivals, shop by fragrance (men/women/unisex), brand story, testimonials, newsletter.
- `/shop` — search (name + brand), filters (gender, category, brand, price range, in stock) that combine, sort (newest, popular, price ↑/↓), removable filter chips, pagination (12/page), mobile filter sheet, empty state, loading skeleton. All state lives in the URL.
- `/products/[slug]` — gallery (thumbnails on desktop, swipe on mobile), size selector that updates price + stock, quantity (capped by stock), Add to bag, Buy now, wishlist, Order on WhatsApp / Ask a question (prefilled with product, size, qty), notes pyramid, reviews with verified-purchase badges and rating breakdown, related products, Product JSON-LD, per-product Open Graph image.
- `/collections`, `/collections/[slug]` — collection pages reuse the shop listing with filters.
- `/wishlist`, `/about`, `/contact`, `/policies/{delivery,returns,privacy,terms}`, 404.
- SEO: `sitemap.xml`, `robots.txt`, default + product OG images, canonical URLs, per-page metadata.

**Data layer:** pages read only from `src/lib/queries/catalog.ts`, which currently serves the demo seed in `src/lib/demo/catalog.ts` (16 products, 3 categories, 3 brands, 5 collections, reviews, testimonials). Filtering/sorting logic is pure (`src/lib/catalog/filter.ts`). Phase 3 swaps the query bodies for Supabase — no page changes.

**Client state:** bag and wishlist in `localStorage` (`src/lib/client/*`), shared across tabs. Bag drawer supports quantity changes, removal, subtotal and sending the whole bag as a WhatsApp order.

**Demo imagery:** generated SVG still-lifes in `public/demo` (`npm run demo:art` regenerates). Replace with real photography via the admin (Phase 6).

**Verified:** typecheck, lint, production build. Browser checks (headless Chrome via DevTools Protocol): desktop 1440px and mobile 360/390px layouts with no horizontal overflow; size change updates price (₦8,500 → ₦14,500) and disables a sold-out size; bag persists across reloads with correct subtotal; WhatsApp order text is correctly URL-encoded; wishlist persists; combined filters/search/sort/pagination return the expected products; invalid URL params are ignored safely.

**Deliberately not yet built (no dead buttons):**
- Account icon / sign-in, writing reviews, saved wishlist across devices → Phase 3.
- Newsletter email form appears automatically once Supabase is configured; until then the section offers WhatsApp updates.
- Cart page, checkout, discount codes, delivery fees → Phase 4. "Buy now" currently adds to the bag and opens it; Phase 4 sends it to checkout.
- Currency selector → with checkout (Phase 4–5).
- Policy pages are **drafts** (`src/content/policies.ts`) — RESH must review them before launch.

### Phase 2 — how to check it yourself
```bash
npm run dev
```
- Home → scroll every section; resize to phone width; open the ☰ menu.
- Search icon → type "oud" → results page.
- Shop → combine filters (e.g. Women + Body Mists + In stock), change sort, remove chips, use page 2.
- Product (e.g. Velvet Rose) → switch sizes (12ml is sold out), change quantity, Add to bag, adjust quantities in the bag, "Order on WhatsApp".
- Heart a few products → Wishlist page; reload — bag and wishlist persist.

### Phase 3 — what was done
**Database** (Supabase project `resh`, ref `ltzszrbkepjjwxegkycv`, eu-west-1), applied with `npm run db:push`:
- `20261127000001_schema.sql` — enums, all 22 requested tables + supporting tables (see Database tables), constraints (money ≥ 0, order totals must add up, line totals = price × qty, one default address, one review per customer per product, slug formats…), indexes, `updated_at` triggers, order numbers (`RSH-100001`…), singleton `store_settings`.
- `20261127000002_functions.sql` — new-user trigger (profile + cart + wishlist), review trigger (forces `pending`, sets **verified purchase** from real paid/delivered orders), product rating aggregation, `search_products()` (shop filtering/sorting/paging in SQL, respects RLS), `rate_limit_hit()` (service role only).
- `20261127000003_rls.sql` — RLS on every table; column-level grants so customers can't change their `role` or a review's `status`; orders/payments writable only by server code.
- `20261127000004_storage.sql` — public `product-images` bucket (5 MB, JPEG/PNG/WebP/AVIF), admin-only writes.
- `src/types/database.ts` generated from the live schema (`npm run db:types`).

**Storefront now reads Supabase** (`src/lib/queries/catalog.ts`). Homepage testimonials are the latest approved 5★ reviews. Demo catalogue loaded with `npm run db:seed` (idempotent).

**Accounts** (Supabase Auth, cookie sessions via `@supabase/ssr`):
- `/register`, `/login`, `/forgot-password`, `/reset-password`, `/auth/confirm` (email links), sign-out.
- `/account` (profile), `/account/addresses` (add/edit/delete/default, Nigerian states), `/account/orders` (history — populated from Phase 4).
- Wishlist syncs to the account (merged on sign-in, mirrored on change, cleared from the device on sign-out).
- Reviews: signed-in customers write one per product; pending until approved; "Verified purchase" set by the database.
- Rate limits: sign-up 5/h/IP; login 20/15 min/IP + 8/15 min/email; reset 5/h/IP + 3/h/email; reviews 5/h/user. Honeypots on sign-up/newsletter. Generic auth errors (no account enumeration). `?next=` redirects limited to same-site paths.
- Header account icon → `/account` (signed-out visitors are sent to `/login?next=…`).

**Verified:**
- `npm run test:rls` — **43/43** authorization checks against the live database (anonymous, two customers, admin).
- `npm run test:e2e` — **18/18** headless-Chrome checks on a production build (catalogue from DB, filters, auth, profile, addresses, wishlist sync, reviews).
- typecheck, lint, production build.

**Bugs found by the tests and fixed:** forms lost what was typed after a failed submit (React 19 resets forms — actions now echo values back); wishlist writes were never sent (supabase-js queries are lazy); clearing the device wishlist on sign-out also deleted it from the account (sync now ignores that change).

### Phase 3 — set-up you need to do in the Supabase dashboard
1. **Authentication → URL Configuration**: Site URL `http://localhost:3000` (change to the real domain at launch); add Redirect URL `http://localhost:3000/**` (later also `https://<your-domain>/**`). Email links won't work without this.
2. **Make yourself admin** (after registering on the site) — SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
3. Before launch: **custom SMTP** (Authentication → Emails) — the built-in sender only allows a few emails per hour.

### Phase 3 — how to check it yourself
```bash
npm run dev
```
- Register with a real email → open the confirmation link → you land in your account.
- Edit your profile; add two addresses, switch the default, delete one.
- Heart some products; sign out (the wishlist disappears from this device); sign in again (it comes back).
- On a product page → "Write a review" → it appears only after approval (Table Editor → reviews → status `approved`, or the admin in Phase 6).
- Forgot password → email → choose a new password.

### Phase 4 — what was done
**Database** (`20261128000001_checkout.sql`):
- `price_cart()` — the single source of truth for what a bag costs: current DB prices, stock checks, discount rules (active/dates/min order/global + per-customer limits/product & collection scope, % or fixed), delivery zone for the state (state-specific zone beats the catch-all; free-delivery threshold). Used by the cart, checkout summary and order creation.
- `create_order()` — one transaction: idempotency check, row-locks the variants, re-prices via `price_cart`, validates payment method against settings + zone, writes the order, item snapshots, stock decrement, inventory movements, discount usage and status history. Duplicate submits return the original order.
- `orders.public_token` — unguessable link for guest order pages.
- Both functions are callable **only by the server** (service role) — browsers can't probe discount codes or forge orders.

**Storefront:**
- `/cart` — server-priced bag: change size per line, quantities, remove, stock/availability warnings, discount code, delivery estimate by state, totals, checkout / WhatsApp.
- `/checkout` — guest or signed-in; saved-address picker; contact + Nigerian address; payment methods shown only if implemented + enabled + allowed for the delivery zone; live summary; idempotent "Place order".
- `/order/[token]` — confirmation & status page (progress, items, totals, payment, delivery, updates, WhatsApp help).
- `/account/orders/[id]` — same view inside the account; order list links to it.
- `/track` — guest lookup by order number + email (rate limited). Footer link added.
- Bag drawer → Checkout / View bag; product "Buy now" → checkout.
- Bag syncs to the customer's account (like the wishlist) and is cleared from the device on sign-out.

**Payment in this phase:** **Pay on Delivery** works end to end (zone-dependent). Paystack, Flutterwave and bank transfer are wired into the data model but hidden until Phase 5 implements them; if no method is available, checkout offers WhatsApp ordering instead.

**Demo configuration** (`npm run db:seed`, all editable data — not code): zones *Abuja (FCT)* ₦2,500 (free over ₦50,000, pay on delivery allowed), *Lagos* ₦5,000, *Rest of Nigeria* ₦6,000; demo code `WELCOME10` (10% off over ₦10,000, once per customer); pay on delivery enabled. **Replace the fees and delete `WELCOME10` before launch** (admin in Phase 6, or Table Editor).

**Verified:**
- `npm run test:checkout` — **31/31** against the live functions (own throwaway product/codes): pricing, merging, stock limits, % / fixed / scoped / expired / min-order / per-customer discounts, zone matching + free threshold, POD zone rule, disabled methods, idempotency (no double charge or double stock decrement), item snapshots, history, inventory movements, discount usage, and a **concurrent race for the last unit** (exactly one wins).
- `npm run test:rls` — now also checks customers see only their own orders and can't mark them paid / change totals.
- `npm run test:e2e` — **34/34** in headless Chrome, including a full guest checkout (bag → WELCOME10 → checkout → Lagos blocks POD → Abuja fee → place order → confirmation → stock −1 → bag emptied → track-order lookup) and bag sync across sign-out/sign-in.
- typecheck, lint, production build.

### Phase 4 — how to check it yourself
```bash
npm run dev
```
- Add two products (one with several sizes) → open the bag → change size/quantity → apply `WELCOME10`.
- Checkout as a guest → choose Lagos (pay on delivery disabled) → FCT (Abuja) → place order → you land on the confirmation page.
- Supabase Table Editor → `orders`, `order_items`, `inventory_movements` → see the order, snapshots and stock change.
- `/track` → order number + email → same order page.
- Sign in, check out with a saved address, then view it under Account → Orders.
- Test orders you place stay in the database — delete them in the Table Editor (and add the stock back) or leave them for the admin in Phase 6.

---

## Setup

```bash
npm install
cp .env.example .env.local   # fill in values when each phase needs them
npm run dev
```

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types + `tsc --noEmit` |
| `npm run db:push` | Apply `supabase/migrations` to the linked hosted project |
| `npm run db:types` | Regenerate `src/types/database.ts` from the live schema |
| `npm run db:seed` | Load/refresh the demo catalogue (service role, idempotent) |
| `npm run test:rls` | Authorization test suite against the Supabase project in `.env.local` |
| `npm run test:checkout` | Pricing / discount / delivery / order-creation tests against the live DB functions |
| `npm run test:e2e` | Headless-Chrome smoke test against a running server (`npm run build && npm start` first) |
| `npm run demo:art` | Regenerate demo SVG imagery |

Supabase CLI is a dev dependency — use `npx supabase …` (e.g. `npx supabase login`, `npx supabase link --project-ref <ref>`).

---

## Architecture

### Rendering & data flow
- **Server Components by default.** Client Components only for interactivity (cart, filters, variant picker, menus).
- **Mutations via Server Actions** (forms, cart sync, admin CRUD). **Route Handlers** only for external callers: payment webhooks, payment callbacks, cron.
- **`cacheComponents` is off** (classic rendering model). Catalogue pages read through the cookie-less public client and use `export const revalidate` (ISR); admin edits call `revalidatePath`/`revalidateTag`. Pages needing the user's session render dynamically.
- **Data access goes through `src/lib/queries/*`**, never inline in pages (catalogue via the cookie-less public client; account data via the user-session client).

### Security model
- **Authorization is enforced in Postgres with RLS**, not in the UI. `profiles.role` is `'customer' | 'admin'`; a `SECURITY DEFINER` function `public.is_admin()` is used by every admin policy. Customers can only read/write rows where `user_id = auth.uid()`.
- Server code double-checks with `requireUser()` / `requireAdmin()` before doing work (defence in depth). The proxy redirect is UX only.
- The service-role client is used only where no user session exists or a transaction must touch rows the user can't (webhooks, order creation with stock locking, cron).
- All Server Action / Route Handler input is validated with **zod**.
- Secrets only in server env; `server-only` import guards prevent them reaching client bundles.

### Money & currency
- Amounts are **integer minor units** (`bigint` kobo/cents) everywhere — no floats.
- **Checkout currency = NGN** initially. Other currencies are **display-only conversions**, labelled as estimates, sourced from a configurable rate provider with a stored `fetched_at`; stale rates are hidden rather than shown.
- Each order stores `currency` + amounts as charged, plus the provider's reported amount/currency on the payment record.
- A currency is only offered for real payment once enabled per provider in store settings (Paystack/Flutterwave support differs by merchant country and account).

### Orders, stock & payments
- **Order status** (`pending → confirmed → processing → shipped → delivered`, or `cancelled`) and **payment status** (`pending, paid, failed, refunded, awaiting_verification, pay_on_delivery`) are separate enums.
- Orders are created by a Postgres function that, in one transaction: re-prices every line from the database (never trusts client prices), locks variant rows, checks stock, applies the discount, computes delivery from the zone, writes `orders` + `order_items` snapshots, and records `inventory_movements`. A client-generated **idempotency key** prevents duplicate orders on double-submit.
- **Payment providers implement one interface** (`src/lib/payments/types.ts`: `initialize`, `verify`, `parseWebhook`) with a registry, so adding e.g. Stripe later is one new file.
- Payment success is only ever set after **server-side verification** with the provider (callback *and* signed webhook both call the same idempotent `confirmPayment()`); processed webhook event IDs are stored to make retries harmless. Amount and currency are checked against the order.
- Bank transfer: unique reference, customer submits transfer details, status `awaiting_verification` until an admin confirms. Pay on delivery: allowed only where enabled per zone/settings.

### Cart
- Guests: `localStorage` (instant, works logged-out). Signed-in: synced to `carts`/`cart_items`; the guest cart merges on login.
- The cart stores variant IDs + quantities only; prices and stock are always re-read from the database.

### Rate limiting
- Postgres-backed fixed-window limiter (a `rate_limits` table + function) for login, registration, password reset, checkout, review and newsletter endpoints — no extra paid service needed. Can be swapped for Upstash/Vercel KV later.

### Folder structure (target)
```
src/
  app/
    (store)/            storefront: home, shop, collections, product/[slug], cart, checkout, about, contact, policies
    (auth)/             login, register, forgot/reset password
    account/            profile, addresses, orders, wishlist (customer-only)
    admin/              dashboard, products, inventory, orders, customers, discounts, reviews, settings
    api/webhooks/       paystack, flutterwave
    api/payments/       provider callbacks
    sitemap.ts, robots.ts, opengraph-image.tsx
  components/
    ui/                 shadcn primitives (generated; restyle via tokens, not ad hoc)
    layout/             header, footer, announcement bar, mobile menu
    store/              product card, gallery, filters, variant picker…
    account/  admin/    feature-specific components
  config/               site constants, navigation
  lib/
    supabase/           clients (server, browser, public, admin)
    queries/            read functions (catalogue, orders…)
    actions/            shared Server Actions
    payments/           provider interface + paystack, flutterwave, bank transfer, POD
    validation/         zod schemas
    auth.ts             requireUser / requireAdmin
    money.ts whatsapp.ts env.ts env.server.ts utils.ts
  types/                database.ts (generated) + domain types
supabase/
  migrations/           SQL migrations (schema, RLS, functions, storage, seed)
```

### Database tables
The 22 requested tables (`profiles, addresses, products, product_images, brands, categories, collections, product_variants, inventory_movements, carts, cart_items, wishlists, wishlist_items, orders, order_items, payments, discounts, discount_usage, reviews, delivery_zones, store_settings, newsletter_subscribers`) plus supporting tables needed to keep it normalized and safe:
- `product_collections` — many-to-many products ↔ collections
- `discount_products`, `discount_collections` — discount restrictions
- `payment_events` — processed webhook IDs (idempotency) and audit trail
- `bank_transfer_submissions` — customer-submitted transfer proof
- `order_status_history` — who changed status/tracking and when
- `exchange_rates` — display-only rates with `fetched_at`
- `rate_limits` — sensitive-endpoint throttling

---

## What I'll need from you (and when)

| When | Item | Notes |
|---|---|---|
| Phase 2 (helpful, not blocking) | **Logo** | SVG ideal; otherwise a high-res transparent PNG. A dark and a light version if you have them. |
| Phase 2 (helpful) | **Product photos** | Square or 4:5, plain/neutral backgrounds, ≥1600px. Demo imagery is used until supplied. |
| Phase 3 ✅ | **Supabase project** | Done. Keys live in `.env.local` only — never in `.env.example`. |
| Phase 3 | **Product list** | Name, brand, category, gender, sizes, price per size, stock, notes, description. A spreadsheet is fine. |
| Phase 5 | **Paystack** | paystack.com account; test keys work immediately, live keys need business verification (CAC docs, bank account). |
| Phase 5 | **Flutterwave** | flutterwave.com account; same as above. |
| Phase 5 | **Bank transfer details** | Account name, number, bank — entered in admin settings, not code. |
| Phase 5/6 | **Business policies** | Delivery zones + fees + timeframes, pay-on-delivery areas, returns policy, contact email, social links. |
| Phase 7 | **Domain + Vercel account** | e.g. resh.ng / reshfragrances.com. |
| Phase 7 | **Email sender (recommended)** | Supabase's built-in email is rate-limited (a few per hour) — fine for testing, not launch. A free Resend/Brevo account as custom SMTP fixes this. |

---

## Outstanding / open questions
- [x] Demo imagery: generated SVG still-lifes (photo download wasn't possible from the dev environment).
- [ ] Set `NEXT_PUBLIC_SITE_URL` in production — Open Graph and JSON-LD URLs use it.
- [x] Brands: **both** RESH own-label and designer brands — `brands.is_house_brand` marks the own label. Demo designer houses "Maison Lune" / "Atelier Noor" are fictional placeholders.
- [ ] Supabase dashboard: URL configuration + custom SMTP (see Phase 3 set-up).
- [ ] Docker Desktop didn't start on this machine (probably needs first-run acceptance). Not required — tests run against the hosted project.
- [ ] Which currencies to *display* at launch (NGN only, or NGN + USD/GBP estimates)? Currency selector is planned with Phase 5 payments.
- [ ] Real delivery zones, fees, (optional) delivery times and pay-on-delivery areas — demo values are live until then.
- [ ] Delete the demo `WELCOME10` code before launch.
