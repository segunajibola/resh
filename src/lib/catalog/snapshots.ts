/**
 * Convert catalogue records into the small, serialisable snapshots the
 * client-side cart and wishlist store. Used by server components to pass
 * props into client components.
 */
import type { Product, ProductVariant } from "@/types/catalog";
import type { CartLine } from "@/lib/client/cart";
import type { WishlistItem } from "@/lib/client/wishlist";
import { minPrice } from "@/lib/catalog/filter";

export function toCartLine(product: Product, variant: ProductVariant): Omit<CartLine, "quantity"> {
  return {
    variantId: variant.id,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand.name,
    size: variant.label,
    fixedSize: product.variants.length === 1,
    priceMinor: variant.priceMinor,
    image: product.images[0]?.url ?? "",
    stock: variant.stock,
  };
}

export function toWishlistItem(product: Product): WishlistItem {
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand.name,
    fromPriceMinor: minPrice(product),
    multipleSizes: product.variants.length > 1,
    image: product.images[0]?.url ?? "",
    imageAlt: product.images[0]?.alt ?? product.name,
  };
}
