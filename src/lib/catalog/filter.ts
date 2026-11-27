/**
 * Pure catalogue helpers (prices, stock) shared by server and client code.
 * Filtering, sorting and paging happen in Postgres — see public.search_products.
 */
import type { Product, ProductVariant } from "@/types/catalog";

export const PAGE_SIZE = 12;

/** Lowest variant price in minor units — what "From ₦…" and price filters use. */
export function minPrice(product: Product): number {
  return Math.min(...product.variants.map((v) => v.priceMinor));
}

export function maxPrice(product: Product): number {
  return Math.max(...product.variants.map((v) => v.priceMinor));
}

export function isInStock(product: Product): boolean {
  return product.variants.some((v) => v.stock > 0);
}

/** The variant to preselect: first in-stock one, otherwise the first. */
export function defaultVariant(product: Product): ProductVariant {
  return product.variants.find((v) => v.stock > 0) ?? product.variants[0];
}
