"use client";

import Link from "next/link";
import { Heart, ShoppingBag, User } from "lucide-react";
import { cartActions, useCart } from "@/lib/client/cart";
import { useWishlist } from "@/lib/client/wishlist";
import { SearchDialog } from "./search-dialog";

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute top-1 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-charcoal px-1 text-[0.5625rem] leading-4 text-ivory tabular-nums">
      {count > 99 ? "99+" : count}
    </span>
  );
}

const iconBtn = "relative inline-flex size-10 items-center justify-center transition-opacity duration-300 hover:opacity-60";

/** Header icons: search, account (sign-in when logged out — handled by the proxy), wishlist, bag. */
export function HeaderActions() {
  const { count } = useCart();
  const wishlist = useWishlist();

  return (
    <div className="flex items-center">
      <SearchDialog />
      <Link href="/account" className={`${iconBtn} hidden sm:inline-flex`} aria-label="Your account">
        <User className="size-[1.15rem]" strokeWidth={1.5} aria-hidden />
      </Link>
      <Link href="/wishlist" className={`${iconBtn} hidden sm:inline-flex`} aria-label={`Wishlist, ${wishlist.count} saved`}>
        <Heart className="size-[1.15rem]" strokeWidth={1.5} aria-hidden />
        <CountBadge count={wishlist.count} />
      </Link>
      <button type="button" onClick={cartActions.open} className={iconBtn} aria-label={`Shopping bag, ${count} item${count === 1 ? "" : "s"}`}>
        <ShoppingBag className="size-[1.15rem]" strokeWidth={1.5} aria-hidden />
        <CountBadge count={count} />
      </button>
    </div>
  );
}
