/**
 * Loads the DEMO catalogue (src/lib/demo/catalog.ts) into Supabase.
 *
 *   npm run db:seed            # uses .env.local
 *
 * Safe to run repeatedly: rows are upserted by slug/sku, and demo images /
 * demo reviews are replaced. It never touches orders, customers or any
 * product whose slug isn't in the demo set.
 *
 * Uses the service-role key (bypasses RLS) — run it only on your machine.
 */
import { createClient } from "@supabase/supabase-js";
import { brands, categories, collections, products, reviews, storeSettings } from "../src/lib/demo/catalog.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function check<T>(label: string, res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(`${label}: ${res.error.message}`);
  return (res.data ?? []) as T;
}

const HOUSE_BRANDS = new Set(["resh"]);
const CATEGORY_COLLECTIONS = new Set([...categories.map((c) => c.slug), "best-sellers"]);

console.log(`Seeding demo catalogue into ${new URL(url).host} …`);

const brandRows = check(
  "brands",
  await db
    .from("brands")
    .upsert(brands.map((b) => ({ slug: b.slug, name: b.name, is_house_brand: HOUSE_BRANDS.has(b.slug) })), { onConflict: "slug" })
    .select("id, slug"),
);
const brandId = new Map(brandRows.map((r) => [r.slug, r.id]));

const categoryRows = check(
  "categories",
  await db
    .from("categories")
    .upsert(
      categories.map((c, i) => ({ slug: c.slug, name: c.name, singular_name: c.singular, description: c.description, sort_order: i })),
      { onConflict: "slug" },
    )
    .select("id, slug"),
);
const categoryId = new Map(categoryRows.map((r) => [r.slug, r.id]));

const collectionRows = check(
  "collections",
  await db
    .from("collections")
    .upsert(
      collections.map((c, i) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        image_url: c.image.url,
        image_alt: c.image.alt,
        sort_order: i,
        is_featured: i < 4,
      })),
      { onConflict: "slug" },
    )
    .select("id, slug"),
);
const collectionId = new Map(collectionRows.map((r) => [r.slug, r.id]));

const now = Date.now();
const productRows = check(
  "products",
  await db
    .from("products")
    .upsert(
      products.map((p) => ({
        slug: p.slug,
        name: p.name,
        brand_id: brandId.get(p.brand.slug),
        category_id: categoryId.get(p.category.slug),
        gender: p.gender,
        tagline: p.tagline,
        description: p.description,
        notes_top: p.notes?.top ?? [],
        notes_heart: p.notes?.heart ?? [],
        notes_base: p.notes?.base ?? [],
        status: "published",
        is_featured: p.isFeatured,
        is_best_seller: p.isBestSeller,
        sales_count: p.salesCount,
        // Keep the demo's relative ages so "New" badges and sorting behave.
        created_at: new Date(now - (Date.parse("2026-11-25") - Date.parse(p.createdAt))).toISOString(),
        published_at: new Date().toISOString(),
      })),
      { onConflict: "slug" },
    )
    .select("id, slug"),
);
const productId = new Map(productRows.map((r) => [r.slug, r.id]));
const demoIds = [...productId.values()];

check(
  "variants",
  await db
    .from("product_variants")
    .upsert(
      products.flatMap((p) =>
        p.variants.map((v, i) => ({
          product_id: productId.get(p.slug),
          sku: v.sku,
          label: v.label,
          size_ml: Number.parseFloat(v.label) || null,
          price: v.priceMinor,
          compare_at_price: v.compareAtMinor ?? null,
          stock: v.stock,
          sort_order: i,
        })),
      ),
      { onConflict: "sku" },
    ),
);

check("clear images", await db.from("product_images").delete().in("product_id", demoIds));
check(
  "images",
  await db.from("product_images").insert(
    products.flatMap((p) =>
      p.images.map((img, i) => ({
        product_id: productId.get(p.slug),
        url: img.url,
        alt: img.alt,
        width: img.width,
        height: img.height,
        sort_order: i,
      })),
    ),
  ),
);

// Curated collections only — category collections and Best Sellers are derived.
check(
  "product_collections",
  await db.from("product_collections").upsert(
    products.flatMap((p) =>
      p.collectionSlugs
        .filter((slug) => !CATEGORY_COLLECTIONS.has(slug))
        .map((slug) => ({ product_id: productId.get(p.slug), collection_id: collectionId.get(slug) })),
    ),
    { onConflict: "product_id,collection_id" },
  ),
);

// Demo reviews have no customer account (user_id null) and are pre-approved.
check("clear demo reviews", await db.from("reviews").delete().in("product_id", demoIds).is("user_id", null));
check(
  "reviews",
  await db.from("reviews").insert(
    reviews.map((r) => ({
      product_id: productId.get(r.productId.replace(/^p-/, "")),
      user_id: null,
      author_name: r.authorName,
      rating: r.rating,
      title: r.title,
      body: r.body,
      status: "approved",
      verified_purchase: r.verifiedPurchase,
      created_at: r.createdAt,
    })),
  ),
);

// ---------- Checkout demo configuration (all editable in the admin, Phase 6) ----------
// PLACEHOLDER fees — replace with RESH's real delivery pricing. No delivery
// times are set, so none are promised to customers.
const DEMO_ZONES = [
  { name: "Abuja (FCT)", states: ["FCT (Abuja)"], fee: 2500_00, free_delivery_threshold: 50000_00, allows_pay_on_delivery: true, sort_order: 0 },
  { name: "Lagos", states: ["Lagos"], fee: 5000_00, free_delivery_threshold: null, allows_pay_on_delivery: false, sort_order: 1 },
  { name: "Rest of Nigeria", states: [] as string[], fee: 6000_00, free_delivery_threshold: null, allows_pay_on_delivery: false, sort_order: 2 },
];
check("clear demo zones", await db.from("delivery_zones").delete().in("name", DEMO_ZONES.map((z) => z.name)));
check("zones", await db.from("delivery_zones").insert(DEMO_ZONES.map((z) => ({ ...z, description: "Demo zone — set real fees in the admin" }))));

check(
  "discounts",
  await db.from("discounts").upsert(
    {
      code: "WELCOME10",
      description: "10% off your first order (demo code)",
      type: "percentage",
      value: 10,
      scope: "all",
      min_order_amount: 10000_00,
      usage_limit_per_customer: 1,
      is_active: true,
    },
    { onConflict: "code" },
  ),
);

check(
  "settings",
  await db.from("store_settings").update({ announcement: storeSettings.announcement, pay_on_delivery_enabled: true }).eq("id", true),
);

console.log(`Done: ${brandRows.length} brands, ${categoryRows.length} categories, ${collectionRows.length} collections, ${productRows.length} products, ${reviews.length} reviews.`);
