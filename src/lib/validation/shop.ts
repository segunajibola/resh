/**
 * Parses the shop page's URL search params into typed, safe filters.
 * Anything invalid is dropped rather than causing an error, so a mangled
 * shared link still shows a sensible page.
 */
import { z } from "zod";
import type { Gender, ProductFilters, SortOption } from "@/types/catalog";

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

export const GENDERS: { value: Gender; label: string }[] = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "unisex", label: "Unisex" },
];

type RawParams = Record<string, string | string[] | undefined>;

/** Accepts ?brand=a&brand=b and ?brand=a,b alike. */
const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? [v] : [])
    .flatMap((s) => s.split(","))
    .map((s) => s.trim())
    .filter(Boolean);

const slug = z.string().regex(/^[a-z0-9-]{1,60}$/);
const price = z.coerce.number().int().min(0).max(10_000_000);

export function parseShopParams(params: RawParams): ProductFilters {
  const one = (k: string) => (Array.isArray(params[k]) ? params[k]![0] : (params[k] as string | undefined));

  const q = one("q")?.trim().slice(0, 80) || undefined;
  const gender = list(params.gender).filter((g): g is Gender => GENDERS.some((x) => x.value === g));
  const category = list(params.category).filter((c) => slug.safeParse(c).success);
  const brand = list(params.brand).filter((b) => slug.safeParse(b).success);
  const minPrice = price.safeParse(one("min")).success ? Number(one("min")) : undefined;
  const maxPrice = price.safeParse(one("max")).success ? Number(one("max")) : undefined;
  const sortRaw = one("sort");
  const sort = SORT_OPTIONS.some((s) => s.value === sortRaw) ? (sortRaw as SortOption) : "newest";
  const page = z.coerce.number().int().min(1).max(1000).safeParse(one("page"));

  return {
    q,
    gender: gender.length ? gender : undefined,
    category: category.length ? category : undefined,
    brand: brand.length ? brand : undefined,
    minPrice: one("min") ? minPrice : undefined,
    maxPrice: one("max") ? maxPrice : undefined,
    inStock: one("stock") === "1" || undefined,
    sort,
    page: page.success ? page.data : 1,
  };
}

/** Number of active filters (not counting sort/page) — shown on the mobile Filters button. */
export function activeFilterCount(f: ProductFilters): number {
  return (
    (f.gender?.length ?? 0) +
    (f.category?.length ?? 0) +
    (f.brand?.length ?? 0) +
    (f.minPrice != null || f.maxPrice != null ? 1 : 0) +
    (f.inStock ? 1 : 0)
  );
}
