"use client";

import Link from "next/link";
import { Heart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "./smart-image";
import { Price } from "./price";
import { useWishlist, wishlistActions } from "@/lib/client/wishlist";

/**
 * Guest wishlist saved in this browser. Prices shown are from when the item
 * was saved; the product page always shows the current price and sizes.
 */
export function WishlistView() {
  const { items } = useWishlist();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 border-y border-sand py-24 text-center">
        <Heart className="size-10 text-taupe" strokeWidth={1} aria-hidden />
        <p className="font-serif text-3xl">Nothing saved yet</p>
        <p className="max-w-sm text-sm text-taupe-deep">Tap the heart on any fragrance to keep it here for later.</p>
        <Button asChild variant="luxe" size="xl" className="mt-2">
          <Link href="/shop">Discover fragrances</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
        {items.map((item) => (
          <li key={item.productId} className="group relative">
            <div className="relative aspect-4/5 overflow-hidden bg-cream">
              <SmartImage src={item.image} alt={item.imageAlt} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
              <button
                type="button"
                onClick={() => wishlistActions.remove(item.productId)}
                aria-label={`Remove ${item.name} from wishlist`}
                className="absolute top-3 right-3 z-10 inline-flex size-9 items-center justify-center rounded-full bg-ivory/85 hover:bg-ivory"
              >
                <X className="size-4" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
            <p className="mt-4 text-[0.625rem] uppercase tracking-eyebrow text-taupe-deep">{item.brand}</p>
            <h2 className="mt-1.5 font-serif text-xl leading-tight">
              <Link href={`/products/${item.slug}`} className="after:absolute after:inset-0 after:content-['']">
                {item.name}
              </Link>
            </h2>
            <Price amountMinor={item.fromPriceMinor} from={item.multipleSizes} className="mt-1.5 text-sm" />
          </li>
        ))}
      </ul>
      <p className="mt-14 text-xs text-taupe-deep">
        Your wishlist is saved on this device. Sign in to keep it across all your devices.
      </p>
    </>
  );
}
