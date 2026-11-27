import Link from "next/link";
import type { Product } from "@/types/catalog";
import { isInStock, minPrice } from "@/lib/catalog/filter";
import { toCartLine, toWishlistItem } from "@/lib/catalog/snapshots";
import { cn } from "@/lib/utils";
import { SmartImage } from "./smart-image";
import { Price } from "./price";
import { RatingStars } from "./rating-stars";
import { WishlistButton } from "./wishlist-button";
import { QuickAdd } from "./quick-add";

export function ProductCard({ product, priority = false, className }: { product: Product; priority?: boolean; className?: string }) {
  const href = `/products/${product.slug}`;
  const inStock = isInStock(product);
  const multiple = product.variants.length > 1;
  const [primary, secondary] = product.images;
  const badge = !inStock ? "Sold out" : product.isBestSeller ? "Best seller" : product.isNew ? "New" : null;
  const cheapest = product.variants.reduce((a, b) => (b.priceMinor < a.priceMinor ? b : a));

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden bg-cream">
        <div className="relative aspect-4/5">
          {primary && (
            <SmartImage
              src={primary.url}
              alt=""
              fill
              priority={priority}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
              className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-[1.03]"
            />
          )}
          {secondary && (
            <SmartImage
              src={secondary.url}
              alt=""
              fill
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
              className="object-cover opacity-0 transition-opacity duration-700 ease-luxe group-hover:opacity-100"
            />
          )}
        </div>

        {badge && (
          <span
            className={cn(
              "absolute top-3 left-3 px-2.5 py-1 text-[0.625rem] uppercase tracking-eyebrow",
              badge === "Sold out" ? "bg-charcoal text-ivory" : "bg-ivory/90 text-charcoal",
            )}
          >
            {badge}
          </span>
        )}

        <WishlistButton item={toWishlistItem(product)} className="absolute top-3 right-3 z-10" />

        <div className="absolute right-3 bottom-3 z-10 lg:left-3 lg:translate-y-2 lg:opacity-0 lg:transition-all lg:duration-500 lg:ease-luxe lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100">
          <QuickAdd productName={product.name} lines={product.variants.map((v) => toCartLine(product, v))} />
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-1.5">
        <p className="text-[0.625rem] uppercase tracking-eyebrow text-taupe-deep">{product.brand.name}</p>
        <h3 className="font-serif text-xl leading-tight">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">
            {product.name}
          </Link>
        </h3>
        <p className="text-xs text-taupe-deep">
          {product.category.singular} · {product.variants.map((v) => v.label).join(" / ")}
        </p>
        {product.ratingCount > 0 && <RatingStars rating={product.ratingAverage} count={product.ratingCount} />}
        <Price
          amountMinor={minPrice(product)}
          compareAtMinor={multiple ? null : cheapest.compareAtMinor}
          from={multiple}
          className="mt-auto pt-1 text-sm"
        />
      </div>
    </article>
  );
}
