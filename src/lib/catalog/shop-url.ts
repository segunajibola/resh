/**
 * Builds shop/collection URLs from filters, so every filter state is a
 * shareable link and the browser back button works naturally.
 * Pure function — used by both server components (chips, pagination) and
 * client components (filter panel, sort).
 */
import type { ProductFilters } from "@/types/catalog";

export type FilterPatch = Partial<Omit<ProductFilters, "collection">>;

export function shopHref(basePath: string, current: ProductFilters, patch: FilterPatch = {}): string {
  const f = { ...current, ...patch };
  // Any change other than the page itself resets to page 1.
  if (!("page" in patch)) f.page = 1;

  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.gender?.length) params.set("gender", f.gender.join(","));
  if (f.category?.length) params.set("category", f.category.join(","));
  if (f.brand?.length) params.set("brand", f.brand.join(","));
  if (f.minPrice != null) params.set("min", String(f.minPrice));
  if (f.maxPrice != null) params.set("max", String(f.maxPrice));
  if (f.inStock) params.set("stock", "1");
  if (f.sort && f.sort !== "newest") params.set("sort", f.sort);
  if (f.page > 1) params.set("page", String(f.page));

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Add or remove one value from a multi-select filter. */
export function toggleValue<T extends string>(list: T[] | undefined, value: T): T[] | undefined {
  const set = new Set(list ?? []);
  if (set.has(value)) set.delete(value);
  else set.add(value);
  return set.size ? [...set] : undefined;
}
