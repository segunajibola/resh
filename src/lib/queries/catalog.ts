/**
 * Storefront catalogue queries — the ONLY place pages get product data from.
 *
 * Reads go through the cookie-less public Supabase client, so pages using
 * them can be statically generated / revalidated (ISR). Row Level Security
 * guarantees only published products, active collections and approved
 * reviews are visible.
 */
import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { PAGE_SIZE } from "@/lib/catalog/filter";
import { siteConfig } from "@/config/site";
import type {
  Brand,
  Category,
  Collection,
  Gender,
  Product,
  ProductFilters,
  ProductPage,
  Review,
  StoreSettings,
  Testimonial,
} from "@/types/catalog";

/* ---------------- Row shapes & mappers ---------------- */

const PRODUCT_SELECT = `
  id, slug, name, gender, tagline, description, notes_top, notes_heart, notes_base,
  is_featured, is_best_seller, sales_count, rating_average, rating_count, created_at,
  brand:brands!inner ( id, slug, name ),
  category:categories!inner ( id, slug, name, singular_name, description ),
  images:product_images ( url, alt, width, height, sort_order ),
  variants:product_variants ( id, sku, label, price, compare_at_price, stock, sort_order ),
  collections:product_collections ( collection:collections ( slug ) )
`;

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  gender: Gender;
  tagline: string | null;
  description: string | null;
  notes_top: string[];
  notes_heart: string[];
  notes_base: string[];
  is_featured: boolean;
  is_best_seller: boolean;
  sales_count: number;
  rating_average: number | string;
  rating_count: number;
  created_at: string;
  brand: { id: string; slug: string; name: string };
  category: { id: string; slug: string; name: string; singular_name: string; description: string | null };
  images: { url: string; alt: string; width: number | null; height: number | null; sort_order: number }[];
  variants: { id: string; sku: string; label: string; price: number; compare_at_price: number | null; stock: number; sort_order: number }[];
  collections: { collection: { slug: string } | null }[];
};

const NEW_ARRIVAL_DAYS = 30;

function toCategory(c: ProductRow["category"]): Category {
  return { id: c.id, slug: c.slug, name: c.name, singular: c.singular_name, description: c.description ?? "" };
}

/** Maps a database row to the storefront Product type. Products with no sellable variants are dropped. */
function toProduct(row: ProductRow): Product | null {
  const variants = [...row.variants]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.label,
      priceMinor: Number(v.price),
      compareAtMinor: v.compare_at_price != null ? Number(v.compare_at_price) : null,
      stock: v.stock,
    }));
  if (variants.length === 0) return null;

  const hasNotes = row.notes_top.length + row.notes_heart.length + row.notes_base.length > 0;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    category: toCategory(row.category),
    gender: row.gender,
    tagline: row.tagline ?? "",
    description: row.description ?? "",
    notes: hasNotes ? { top: row.notes_top, heart: row.notes_heart, base: row.notes_base } : null,
    images: [...row.images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => ({ url: i.url, alt: i.alt, width: i.width ?? 1200, height: i.height ?? 1500 })),
    variants,
    isFeatured: row.is_featured,
    isBestSeller: row.is_best_seller,
    isNew: Date.now() - Date.parse(row.created_at) < NEW_ARRIVAL_DAYS * 86_400_000,
    salesCount: row.sales_count,
    ratingAverage: Number(row.rating_average),
    ratingCount: row.rating_count,
    createdAt: row.created_at,
    collectionSlugs: row.collections.map((c) => c.collection?.slug).filter((s): s is string => Boolean(s)),
  };
}

const toProducts = (rows: ProductRow[] | null) => (rows ?? []).map(toProduct).filter((p): p is Product => p !== null);

/** Throw on query errors so they surface in logs / error boundaries instead of silently showing empty pages. */
function must<T>(label: string, res: { data: T | null; error: { message: string } | null }): T | null {
  if (res.error) throw new Error(`[catalog] ${label}: ${res.error.message}`);
  return res.data;
}

const db = () => createPublicClient();

/* ---------------- Settings ---------------- */

export const getStoreSettings = cache(async (): Promise<StoreSettings> => {
  const row = must(
    "settings",
    await db().from("store_settings").select("store_name, announcement, whatsapp_number, contact_email, social_links").maybeSingle(),
  ) as { store_name: string; announcement: string | null; whatsapp_number: string; contact_email: string | null; social_links: unknown } | null;

  const socials = Array.isArray(row?.social_links)
    ? (row.social_links as { label?: unknown; href?: unknown }[])
        .filter((s) => typeof s.label === "string" && typeof s.href === "string" && /^https:\/\//.test(s.href as string))
        .map((s) => ({ label: s.label as string, href: s.href as string }))
    : [];

  return {
    storeName: row?.store_name ?? siteConfig.name,
    announcement: row?.announcement ?? null,
    whatsappNumber: row?.whatsapp_number ?? siteConfig.whatsappNumber,
    contactEmail: row?.contact_email ?? null,
    socials,
  };
});

/* ---------------- Taxonomy ---------------- */

export const getBrands = cache(async (): Promise<Brand[]> => {
  return (must("brands", await db().from("brands").select("id, slug, name").order("name")) as Brand[]) ?? [];
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const rows = must(
    "categories",
    await db().from("categories").select("id, slug, name, singular_name, description").order("sort_order"),
  ) as ProductRow["category"][] | null;
  return (rows ?? []).map(toCategory);
});

type CollectionRow = { id: string; slug: string; name: string; description: string | null; image_url: string | null; image_alt: string | null };

const toCollection = (c: CollectionRow): Collection => ({
  id: c.id,
  slug: c.slug,
  name: c.name,
  description: c.description ?? "",
  image: { url: c.image_url ?? "/demo/campaign/collection-best-sellers.svg", alt: c.image_alt ?? c.name, width: 800, height: 1000 },
});

const COLLECTION_SELECT = "id, slug, name, description, image_url, image_alt";

export const getCollections = cache(async (): Promise<Collection[]> => {
  const rows = must("collections", await db().from("collections").select(COLLECTION_SELECT).order("sort_order")) as CollectionRow[] | null;
  return (rows ?? []).map(toCollection);
});

export const getCollectionBySlug = cache(async (slug: string): Promise<Collection | null> => {
  const row = must("collection", await db().from("collections").select(COLLECTION_SELECT).eq("slug", slug).maybeSingle()) as CollectionRow | null;
  return row ? toCollection(row) : null;
});

export async function getFeaturedCollections(): Promise<Collection[]> {
  const rows = must(
    "featured collections",
    await db().from("collections").select(COLLECTION_SELECT).eq("is_featured", true).order("sort_order").limit(4),
  ) as CollectionRow[] | null;
  return (rows ?? []).map(toCollection);
}

/* ---------------- Products ---------------- */

/** Shop / collection listing: filtering, sorting and paging happen in Postgres (search_products). */
export async function searchProducts(filters: ProductFilters): Promise<ProductPage> {
  const client = db();
  const pageSize = PAGE_SIZE;
  const fetchPage = async (page: number) =>
    must(
      "search",
      await client.rpc("search_products", {
        // Omitted (undefined) arguments fall back to the SQL defaults (= no filter).
        p_query: filters.q,
        p_genders: filters.gender,
        p_categories: filters.category,
        p_brands: filters.brand,
        p_min_price: filters.minPrice != null ? filters.minPrice * 100 : undefined,
        p_max_price: filters.maxPrice != null ? filters.maxPrice * 100 : undefined,
        p_in_stock: Boolean(filters.inStock),
        p_collection: filters.collection,
        p_sort: filters.sort,
        p_limit: pageSize,
        p_offset: (page - 1) * pageSize,
      }),
    ) as { id: string; total_count: number }[] | null;

  let page = Math.max(1, filters.page);
  let hits = (await fetchPage(page)) ?? [];
  // Page beyond the end (e.g. an old link) → show the last page instead of nothing.
  if (hits.length === 0 && page > 1) {
    const first = (await fetchPage(1)) ?? [];
    const total = Number(first[0]?.total_count ?? 0);
    const last = Math.max(1, Math.ceil(total / pageSize));
    page = last;
    hits = last === 1 ? first : ((await fetchPage(last)) ?? []);
  }

  const total = Number(hits[0]?.total_count ?? 0);
  const ids = hits.map((h) => h.id);
  const rows = ids.length
    ? (must("search products", await client.from("products").select(PRODUCT_SELECT).in("id", ids)) as ProductRow[] | null)
    : [];
  const byId = new Map(toProducts(rows).map((p) => [p.id, p]));

  return {
    items: ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p)),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    pageSize,
  };
}

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  const row = must("product", await db().from("products").select(PRODUCT_SELECT).eq("slug", slug).maybeSingle()) as ProductRow | null;
  return row ? toProduct(row) : null;
});

export async function getAllProductSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  const rows = must("slugs", await db().from("products").select("slug, updated_at")) as { slug: string; updated_at: string }[] | null;
  return (rows ?? []).map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
}

export async function getBestSellers(limit = 8): Promise<Product[]> {
  const rows = must(
    "best sellers",
    await db().from("products").select(PRODUCT_SELECT).eq("is_best_seller", true).order("sales_count", { ascending: false }).limit(limit),
  ) as ProductRow[] | null;
  return toProducts(rows);
}

export async function getNewArrivals(limit = 8): Promise<Product[]> {
  const rows = must(
    "new arrivals",
    await db().from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }).limit(limit),
  ) as ProductRow[] | null;
  return toProducts(rows);
}

/** Same category first, then same gender/collection — excluding the product itself. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const rows = must(
    "related",
    await db().from("products").select(PRODUCT_SELECT).neq("id", product.id).order("sales_count", { ascending: false }).limit(24),
  ) as ProductRow[] | null;
  const score = (p: Product) =>
    (p.category.id === product.category.id ? 2 : 0) +
    (p.gender === product.gender || p.gender === "unisex" ? 1 : 0) +
    (p.collectionSlugs.some((c) => product.collectionSlugs.includes(c)) ? 1 : 0);
  return toProducts(rows)
    .sort((a, b) => score(b) - score(a) || b.salesCount - a.salesCount)
    .slice(0, limit);
}

/* ---------------- Reviews ---------------- */

type ReviewRow = {
  id: string;
  product_id: string;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
  verified_purchase: boolean;
};

const toReview = (r: ReviewRow): Review => ({
  id: r.id,
  productId: r.product_id,
  authorName: r.author_name,
  rating: r.rating,
  title: r.title,
  body: r.body,
  createdAt: r.created_at,
  verifiedPurchase: r.verified_purchase,
});

/** Approved reviews only (RLS also enforces this for the public client). */
export async function getProductReviews(productId: string): Promise<Review[]> {
  const rows = must(
    "reviews",
    await db()
      .from("reviews")
      .select("id, product_id, author_name, rating, title, body, created_at, verified_purchase")
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50),
  ) as ReviewRow[] | null;
  return (rows ?? []).map(toReview);
}

/** Homepage testimonials: the latest approved five-star reviews. */
export async function getTestimonials(limit = 3): Promise<Testimonial[]> {
  const rows = must(
    "testimonials",
    await db()
      .from("reviews")
      .select("id, author_name, body, product:products!inner ( name )")
      .eq("status", "approved")
      .eq("rating", 5)
      .order("created_at", { ascending: false })
      .limit(limit),
  ) as { id: string; author_name: string; body: string; product: { name: string } }[] | null;
  return (rows ?? []).map((r) => ({ id: r.id, authorName: r.author_name, quote: r.body, productName: r.product.name }));
}
