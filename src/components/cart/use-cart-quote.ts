"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { getCartQuote } from "@/lib/actions/cart";
import { cartActions, useCart } from "@/lib/client/cart";
import type { Quote } from "@/lib/checkout/types";

/** False during server render / hydration, true afterwards — avoids flashing an "empty bag" before localStorage loads. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/**
 * Prices the current bag on the server whenever it (or the code / state)
 * changes, with a short debounce. Also refreshes the bag's stored display
 * prices and stock so the drawer stays accurate.
 */
export function useCartQuote({ discountCode, state, email }: { discountCode?: string; state?: string; email?: string }) {
  const { lines } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Loading = the inputs changed since the last answer arrived (no extra state updates in the effect).
  const [resolvedKey, setResolvedKey] = useState("");
  const requestId = useRef(0);

  const items = useMemo(() => lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), [lines]);
  const key = JSON.stringify([items, discountCode ?? "", state ?? "", email ?? ""]);

  useEffect(() => {
    if (items.length === 0) return; // nothing to price (see return value below)
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      const res = await getCartQuote({
        items,
        discountCode: discountCode || undefined,
        state: state || undefined,
        email: email || undefined,
      });
      if (id !== requestId.current) return; // a newer request superseded this one
      setResolvedKey(key);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setError(null);
      setQuote(res.quote);
      cartActions.refresh(
        res.quote.lines.map((l) => ({
          variantId: l.variantId,
          priceMinor: l.unitPrice,
          stock: l.stock,
          name: l.name,
          brand: l.brand,
          size: l.label,
          image: l.imageUrl ?? "",
        })),
      );
    }, 250);
    return () => clearTimeout(timer);
    // `key` captures every input; items/code/state/email are derived from it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const empty = items.length === 0;
  return { lines, quote: empty ? null : quote, error: empty ? null : error, loading: !empty && resolvedKey !== key };
}
