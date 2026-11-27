/**
 * Wishlist (client side).
 *
 * Phase 2: saved in localStorage for guests. Phase 3–4: signed-in customers'
 * wishlists move to the wishlists/wishlist_items tables and guest items are
 * merged on login.
 */
"use client";

import { createPersistedStore } from "@/lib/client/persisted-store";

export type WishlistItem = {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  /** Lowest price when saved — display only. */
  fromPriceMinor: number;
  multipleSizes: boolean;
  image: string;
  imageAlt: string;
};

type WishlistState = { items: WishlistItem[] };

const isWishlist = (v: unknown): v is WishlistState =>
  typeof v === "object" && v !== null && Array.isArray((v as WishlistState).items);

/** Exposed for WishlistSync (account sync); components should use the hook + actions. */
export const wishlistStore = createPersistedStore<WishlistState>("resh.wishlist.v2", { items: [] }, isWishlist);

/**
 * Clears this device's copy WITHOUT removing anything from the account
 * (used on sign-out). The sync component ignores this change.
 */
export const wishlistSyncState = { suspended: false };
export function clearDeviceWishlist() {
  wishlistSyncState.suspended = true;
  wishlistStore.set({ items: [] });
}

export const wishlistActions = {
  /** Adds or removes the item. Returns true if it is now saved. */
  toggle(item: WishlistItem): boolean {
    let saved = false;
    wishlistStore.set((prev) => {
      const exists = prev.items.some((i) => i.productId === item.productId);
      saved = !exists;
      return {
        items: exists ? prev.items.filter((i) => i.productId !== item.productId) : [item, ...prev.items],
      };
    });
    return saved;
  },
  remove(productId: string) {
    wishlistStore.set((prev) => ({ items: prev.items.filter((i) => i.productId !== productId) }));
  },
};

export function useWishlist() {
  const { items } = wishlistStore.useValue();
  return { items, count: items.length, has: (productId: string) => items.some((i) => i.productId === productId) };
}
