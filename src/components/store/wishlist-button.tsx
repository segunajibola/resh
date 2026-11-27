"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useWishlist, wishlistActions, type WishlistItem } from "@/lib/client/wishlist";
import { cn } from "@/lib/utils";

/** Heart toggle. `variant="icon"` floats on product images; `"button"` sits beside Add to bag. */
export function WishlistButton({
  item,
  variant = "icon",
  className,
}: {
  item: WishlistItem;
  variant?: "icon" | "button";
  className?: string;
}) {
  const { has } = useWishlist();
  const saved = has(item.productId);

  function onClick() {
    const nowSaved = wishlistActions.toggle(item);
    toast(nowSaved ? `${item.name} saved to your wishlist` : `${item.name} removed from your wishlist`);
  }

  const label = saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`;

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        className={cn(
          "inline-flex size-12 shrink-0 items-center justify-center border border-charcoal/25 transition-colors duration-300 ease-luxe hover:border-charcoal",
          className,
        )}
      >
        <Heart className={cn("size-4.5", saved && "fill-charcoal")} strokeWidth={1.5} aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full bg-ivory/80 backdrop-blur-sm transition-all duration-300 ease-luxe hover:bg-ivory",
        className,
      )}
    >
      <Heart className={cn("size-4", saved && "fill-charcoal")} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
