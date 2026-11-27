"use client";

/**
 * Keeps the bag in sync with the customer's account (carts / cart_items) so
 * it follows them across devices. Same pattern as WishlistSync:
 *   - on sign-in: merge device + account (larger quantity wins), save both;
 *   - every change is mirrored to cart_items (RLS: own cart only);
 *   - on sign-out the device copy is cleared without touching the account.
 * Prices shown are refreshed from the server on the cart/checkout pages.
 */
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import { cartStore, cartSyncState, MAX_LINE_QTY, type CartLine } from "@/lib/client/cart";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ServerItem = {
  quantity: number;
  variant: {
    id: string;
    label: string;
    price: number;
    stock: number;
    product: {
      id: string;
      slug: string;
      name: string;
      brand: { name: string };
      images: { url: string; sort_order: number }[];
      variants: { id: string }[];
    } | null;
  } | null;
};

function toLine(item: ServerItem): CartLine | null {
  const v = item.variant;
  const p = v?.product;
  if (!v || !p) return null;
  return {
    variantId: v.id,
    productId: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand.name,
    size: v.label,
    fixedSize: p.variants.length === 1,
    priceMinor: Number(v.price),
    image: [...p.images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? "",
    stock: v.stock,
    quantity: item.quantity,
  };
}

const snapshot = (lines: CartLine[]) => new Map(lines.map((l) => [l.variantId, l.quantity]));

export function CartSync() {
  const cartId = useRef<string | null>(null);
  const synced = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const supabase = createClient();
    let unsubscribeStore: (() => void) | undefined;
    let attachedUser: string | null = null;

    const report = ({ error }: { error: { message: string } | null }) => {
      if (error) console.error("[cart] sync failed:", error.message);
    };

    async function attach() {
      const { data: cart } = await supabase.from("carts").select("id").maybeSingle();
      if (!cart) return;
      cartId.current = cart.id;
      cartSyncState.suspended = false;

      const { data } = await supabase
        .from("cart_items")
        .select(
          "quantity, variant:product_variants ( id, label, price, stock, product:products ( id, slug, name, brand:brands ( name ), images:product_images ( url, sort_order ), variants:product_variants ( id ) ) )",
        )
        .eq("cart_id", cart.id);
      const serverLines = ((data ?? []) as unknown as ServerItem[]).map(toLine).filter((l): l is CartLine => l !== null);

      // Merge: union of both, larger quantity wins (avoids doubling on every sign-in).
      const merged = new Map<string, CartLine>();
      for (const l of [...serverLines, ...cartStore.get().lines.filter((l) => UUID.test(l.variantId))]) {
        const prev = merged.get(l.variantId);
        merged.set(l.variantId, prev ? { ...prev, quantity: Math.min(MAX_LINE_QTY, Math.max(prev.quantity, l.quantity)) } : l);
      }
      const lines = [...merged.values()];

      if (lines.length) {
        await supabase
          .from("cart_items")
          .upsert(lines.map((l) => ({ cart_id: cart.id, variant_id: l.variantId, quantity: l.quantity })), { onConflict: "cart_id,variant_id" })
          .then(report);
      }
      synced.current = snapshot(lines);
      cartStore.set({ lines });

      unsubscribeStore?.();
      unsubscribeStore = cartStore.subscribe(() => {
        const id = cartId.current;
        if (!id || cartSyncState.suspended) return;
        const now = snapshot(cartStore.get().lines);
        const upserts = [...now].filter(([v, q]) => UUID.test(v) && synced.current.get(v) !== q);
        const removed = [...synced.current.keys()].filter((v) => !now.has(v));
        synced.current = now;
        if (upserts.length) {
          supabase
            .from("cart_items")
            .upsert(upserts.map(([variant_id, quantity]) => ({ cart_id: id, variant_id, quantity })), { onConflict: "cart_id,variant_id" })
            .then(report);
        }
        if (removed.length) supabase.from("cart_items").delete().eq("cart_id", id).in("variant_id", removed).then(report);
      });
    }

    function detach() {
      unsubscribeStore?.();
      unsubscribeStore = undefined;
      cartId.current = null;
      synced.current = new Map();
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        attachedUser = null;
        detach();
      } else if (session && (event === "INITIAL_SESSION" || event === "SIGNED_IN") && attachedUser !== session.user.id) {
        attachedUser = session.user.id;
        setTimeout(() => void attach(), 0); // never call Supabase inside this callback
      }
    });

    return () => {
      sub.subscription.unsubscribe();
      detach();
    };
  }, []);

  return null;
}
