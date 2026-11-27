"use client";

/**
 * Keeps the wishlist in sync with the database for signed-in customers.
 *
 * The UI always reads the local (localStorage) wishlist so it's instant and
 * works on statically-rendered pages. When a customer is signed in:
 *   - on sign-in, local items are merged into their account and the account's
 *     items are loaded locally (so the wishlist follows them across devices);
 *   - every add/remove is mirrored to wishlist_items (RLS: own rows only);
 *   - on sign-out, the local copy is cleared (shared-device privacy).
 */
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import { wishlistStore, wishlistSyncState, type WishlistItem } from "@/lib/client/wishlist";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ServerRow = {
  product: {
    id: string;
    slug: string;
    name: string;
    brand: { name: string };
    images: { url: string; alt: string; sort_order: number }[];
    variants: { price: number }[];
  } | null;
};

function toItem(row: ServerRow): WishlistItem | null {
  const p = row.product;
  if (!p || p.variants.length === 0) return null;
  const image = [...p.images].sort((a, b) => a.sort_order - b.sort_order)[0];
  return {
    productId: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand.name,
    fromPriceMinor: Math.min(...p.variants.map((v) => Number(v.price))),
    multipleSizes: p.variants.length > 1,
    image: image?.url ?? "",
    imageAlt: image?.alt ?? p.name,
  };
}

export function WishlistSync() {
  const wishlistId = useRef<string | null>(null);
  const synced = useRef<Set<string>>(new Set());

  useEffect(() => {
    const supabase = createClient();
    let unsubscribeStore: (() => void) | undefined;

    async function attach() {
      const { data: wl } = await supabase.from("wishlists").select("id").maybeSingle();
      if (!wl) return;
      wishlistId.current = wl.id;
      wishlistSyncState.suspended = false;

      const { data } = await supabase
        .from("wishlist_items")
        .select("product:products ( id, slug, name, brand:brands ( name ), images:product_images ( url, alt, sort_order ), variants:product_variants ( price ) )")
        .eq("wishlist_id", wl.id);
      const serverItems = ((data ?? []) as unknown as ServerRow[]).map(toItem).filter((i): i is WishlistItem => i !== null);
      const serverIds = new Set(serverItems.map((i) => i.productId));

      // Push local-only items (valid product ids) up to the account.
      const localOnly = wishlistStore.get().items.filter((i) => UUID.test(i.productId) && !serverIds.has(i.productId));
      if (localOnly.length) {
        await supabase.from("wishlist_items").upsert(
          localOnly.map((i) => ({ wishlist_id: wl.id, product_id: i.productId })),
          { onConflict: "wishlist_id,product_id", ignoreDuplicates: true },
        );
      }

      const merged = [...localOnly, ...serverItems];
      synced.current = new Set(merged.map((i) => i.productId));
      wishlistStore.set({ items: merged });

      // Mirror later changes.
      unsubscribeStore?.();
      unsubscribeStore = wishlistStore.subscribe(() => {
        const id = wishlistId.current;
        if (!id || wishlistSyncState.suspended) return;
        const now = new Set(wishlistStore.get().items.map((i) => i.productId));
        const added = [...now].filter((p) => !synced.current.has(p) && UUID.test(p));
        const removed = [...synced.current].filter((p) => !now.has(p));
        synced.current = now;
        // Supabase queries are lazy: they only run once awaited / .then()-ed.
        const report = ({ error }: { error: { message: string } | null }) => {
          if (error) console.error("[wishlist] sync failed:", error.message);
        };
        if (added.length) {
          supabase
            .from("wishlist_items")
            .upsert(added.map((product_id) => ({ wishlist_id: id, product_id })), { onConflict: "wishlist_id,product_id", ignoreDuplicates: true })
            .then(report);
        }
        if (removed.length) {
          supabase.from("wishlist_items").delete().eq("wishlist_id", id).in("product_id", removed).then(report);
        }
      });
    }

    function detach(clearLocal: boolean) {
      unsubscribeStore?.();
      unsubscribeStore = undefined;
      wishlistId.current = null;
      synced.current = new Set();
      if (clearLocal) wishlistStore.set({ items: [] });
    }

    // Several auth events can arrive for one sign-in (e.g. SIGNED_IN + INITIAL_SESSION); attach once per user.
    let attachedUser: string | null = null;

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        attachedUser = null;
        detach(true);
      } else if (session && (event === "INITIAL_SESSION" || event === "SIGNED_IN") && attachedUser !== session.user.id) {
        attachedUser = session.user.id;
        // Defer: calling Supabase inside this callback can deadlock the auth lock.
        setTimeout(() => void attach(), 0);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
      detach(false);
    };
  }, []);

  return null;
}
