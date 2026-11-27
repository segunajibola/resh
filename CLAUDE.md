# CLAUDE.md

## Project
RESH — premium fragrance e-commerce (perfume oils, body mists, body sprays), Abuja, Nigeria.
Minimalist-luxury editorial design. Progress, architecture and outstanding work: see DEVELOPMENT.md
(keep it updated at the end of every phase).

## Stack
- Next.js 16 App Router + TypeScript, React 19, Turbopack. See @AGENTS.md — APIs differ from older
  Next (e.g. `middleware.ts` is `src/proxy.ts`, `cookies()`/`params` are async). Read
  `node_modules/next/dist/docs/` before writing Next-specific code.
- `cacheComponents` is deliberately **off**. Don't add `"use cache"` without discussing.
- Tailwind v4 (config lives in `src/app/globals.css`), shadcn/ui (Radix) in `src/components/ui`.
- Supabase (Postgres + RLS, Auth, Storage); Paystack + Flutterwave; zod v4; lucide-react icons. Vercel.
- npm; Supabase CLI via `npx supabase`.

## Rules
- Server Components by default; `"use client"` only where interactivity needs it.
- Authorization = RLS + `requireUser()`/`requireAdmin()` on the server. Never rely on UI role checks.
- Money is integer minor units (kobo). Format with `formatMoney()`.
- WhatsApp links only via `lib/whatsapp.ts`.
- Pages read data through `src/lib/queries/*`, never hardcoded product data in components.
- No buttons that do nothing; no fake payment success; no secrets in client code.
- Validate all external input with zod on the server.

## Design tokens (globals.css)
- Backgrounds: `bg-ivory` (page), `bg-cream` (sections/cards), `bg-sand` (borders, image backdrops).
- Text: `text-charcoal` (primary), `text-taupe-deep` (secondary). `text-taupe` / `text-gold` are
  decorative only on light backgrounds (fail AA); fine as text on `bg-charcoal`. Gold text on light → `text-gold-deep`.
- Headings use the serif automatically (`h1–h4`). Small caps labels: `.eyebrow`. Page width: `.container-luxe`.
- Motion: `duration-300 ease-luxe`, subtle only; reduced-motion is respected globally.
- Gold is an accent, used sparingly. No gradients, no emoji icons.

## Database
- Migrations in `supabase/migrations`; apply with `npm run db:push` (the CLI requires the user's consent for hosted DBs), then `npm run db:types`.
- Never edit an applied migration — add a new one.
- After schema/policy changes run `npm run test:rls`; after UI/auth changes run `npm run test:e2e` (needs a running build).
- supabase-js queries are lazy — always `await` or `.then()` them.
- Forms: Server Actions return `FormState` including `values` (React 19 resets forms); use `defaultValue={state.values?.x}`.
- Secrets only in `.env.local` (git-ignored). `.env.example` holds placeholders only.

## Commands
`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm run db:push` · `npm run db:types` · `npm run demo:art` · `npm run db:seed` · `npm run test:rls` · `npm run test:e2e`

## Where things live
- Storefront routes: `src/app/(store)/…`; shared listing UI `components/shop/shop-view.tsx` (shop + collections).
- Catalogue reads: `src/lib/queries/catalog.ts` (demo seed until Phase 3). Pure filter/sort: `lib/catalog/filter.ts`.
- Bag & wishlist (client, localStorage): `lib/client/cart.ts`, `lib/client/wishlist.ts`; drawer `components/cart/cart-drawer.tsx`.
- Buttons: shadcn `<Button variant="luxe | luxe-outline | luxe-light" size="xl">` for brand CTAs.
- Images: always `<SmartImage>` (SVG served unoptimised, photos optimised).
