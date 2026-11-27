/**
 * Domain types for the storefront catalogue.
 *
 * These describe what pages and components work with. In Phase 3 the
 * query functions in src/lib/queries map Supabase rows onto these types,
 * so components never depend on the database shape directly.
 */

export type Gender = "men" | "women" | "unisex";

export type Brand = {
  id: string;
  slug: string;
  name: string;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  /** Singular label for product pages, e.g. "Perfume oil". */
  singular: string;
  description: string;
};

export type ProductImage = {
  url: string;
  alt: string;
  width: number;
  height: number;
};

export type ProductVariant = {
  id: string;
  sku: string;
  /** Display label, e.g. "6ml". */
  label: string;
  /** Price in minor units (kobo). */
  priceMinor: number;
  /** Optional original price for showing a reduction. */
  compareAtMinor?: number | null;
  stock: number;
};

export type FragranceNotes = {
  top: string[];
  heart: string[];
  base: string[];
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: Brand;
  category: Category;
  gender: Gender;
  /** One line for cards and metadata. */
  tagline: string;
  description: string;
  notes: FragranceNotes | null;
  images: ProductImage[];
  /** Always at least one. Fixed-size products have exactly one. */
  variants: ProductVariant[];
  isFeatured: boolean;
  isBestSeller: boolean;
  /** Added recently (last 30 days) — computed by the query layer. */
  isNew: boolean;
  /** Units sold — drives "popularity" sorting. */
  salesCount: number;
  ratingAverage: number;
  ratingCount: number;
  /** ISO timestamp — drives "newest" sorting and New Arrivals. */
  createdAt: string;
  /** Slugs of curated collections this product belongs to. */
  collectionSlugs: string[];
};

export type Collection = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: ProductImage;
};

export type Review = {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
  verifiedPurchase: boolean;
};

export type Testimonial = {
  id: string;
  authorName: string;
  location?: string;
  quote: string;
  productName: string;
};

export type StoreSettings = {
  storeName: string;
  announcement: string | null;
  whatsappNumber: string;
  contactEmail: string | null;
  socials: { label: string; href: string }[];
};

/* ---------- Shop listing ---------- */

export type SortOption = "newest" | "price-asc" | "price-desc" | "popular";

export type ProductFilters = {
  q?: string;
  gender?: Gender[];
  category?: string[];
  brand?: string[];
  /** Major units (naira) — what the customer types. */
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  collection?: string;
  sort: SortOption;
  page: number;
};

export type ProductPage = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
};
