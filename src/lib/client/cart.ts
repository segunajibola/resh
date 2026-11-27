/**
 * Shopping bag (client side).
 *
 * Phase 2: stored in localStorage so it survives reloads and return visits.
 * Phase 4: synced to the carts/cart_items tables for signed-in customers,
 * and — importantly — every price and stock level is re-checked on the
 * server at checkout. The price stored here is for display only.
 */
"use client";

import { createMemoryStore, createPersistedStore } from "@/lib/client/persisted-store";

/** Hard cap per line, regardless of stock. */
export const MAX_LINE_QTY = 10;

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  size: string;
  /** True when the product only comes in one size (size isn't a choice). */
  fixedSize: boolean;
  priceMinor: number;
  image: string;
  quantity: number;
  /** Stock when added — used to cap the quantity stepper. */
  stock: number;
};

type CartState = { lines: CartLine[] };

const isCart = (v: unknown): v is CartState =>
  typeof v === "object" && v !== null && Array.isArray((v as CartState).lines);

const store = createPersistedStore<CartState>("resh.cart.v2", { lines: [] }, isCart);

/** Whether the slide-out bag is open. */
export const cartDrawer = createMemoryStore(false);

const maxFor = (line: Pick<CartLine, "stock">) => Math.max(0, Math.min(MAX_LINE_QTY, line.stock));

export const cartActions = {
  /** Adds (or increases) a line. Returns the quantity actually added. */
  add(line: Omit<CartLine, "quantity">, quantity = 1): number {
    let added = 0;
    store.set((prev) => {
      const existing = prev.lines.find((l) => l.variantId === line.variantId);
      const current = existing?.quantity ?? 0;
      const next = Math.min(maxFor(line), current + quantity);
      added = next - current;
      if (added <= 0) return prev;
      const updated = { ...line, quantity: next };
      return {
        lines: existing
          ? prev.lines.map((l) => (l.variantId === line.variantId ? updated : l))
          : [...prev.lines, updated],
      };
    });
    return added;
  },

  setQuantity(variantId: string, quantity: number) {
    store.set((prev) => ({
      lines: prev.lines
        .map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(maxFor(l), Math.max(0, quantity)) } : l))
        .filter((l) => l.quantity > 0),
    }));
  },

  remove(variantId: string) {
    store.set((prev) => ({ lines: prev.lines.filter((l) => l.variantId !== variantId) }));
  },

  clear() {
    store.set({ lines: [] });
  },

  open() {
    cartDrawer.set(true);
  },
};

export function useCart() {
  const { lines } = store.useValue();
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotalMinor = lines.reduce((sum, l) => sum + l.priceMinor * l.quantity, 0);
  return { lines, count, subtotalMinor };
}
