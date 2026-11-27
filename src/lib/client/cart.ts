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

/** Exposed for CartSync (account sync); components should use useCart() + cartActions. */
export const cartStore = createPersistedStore<CartState>("resh.cart.v2", { lines: [] }, isCart);
const store = cartStore;

/** When true, CartSync ignores the next change (used when clearing the device copy on sign-out). */
export const cartSyncState = { suspended: false };

/** Whether the slide-out bag is open. */
export const cartDrawer = createMemoryStore(false);

const maxFor = (line: Pick<CartLine, "stock">) => Math.max(0, Math.min(MAX_LINE_QTY, line.stock));

/** Fresh server data for a line (from a cart quote). */
export type LineRefresh = Pick<CartLine, "variantId" | "priceMinor" | "stock" | "name" | "brand" | "size" | "image">;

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
        .map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_LINE_QTY, Math.max(0, quantity)) } : l))
        .filter((l) => l.quantity > 0),
    }));
  },

  /** Switch a line to another size of the same product, keeping the quantity (merges if that size is already in the bag). */
  changeVariant(oldVariantId: string, next: Omit<CartLine, "quantity">) {
    store.set((prev) => {
      const old = prev.lines.find((l) => l.variantId === oldVariantId);
      if (!old || oldVariantId === next.variantId) return prev;
      const existing = prev.lines.find((l) => l.variantId === next.variantId);
      const quantity = Math.max(1, Math.min(maxFor(next), old.quantity + (existing?.quantity ?? 0)));
      const merged = { ...next, quantity };
      const rest = prev.lines.filter((l) => l.variantId !== next.variantId);
      return { lines: rest.map((l) => (l.variantId === oldVariantId ? merged : l)) };
    });
  },

  /** Update display prices / stock from the server's quote (never removes lines — the customer decides). */
  refresh(updates: LineRefresh[]) {
    const byId = new Map(updates.map((u) => [u.variantId, u]));
    const current = store.get().lines;
    const changed = current.some((l) => {
      const u = byId.get(l.variantId);
      return u && (u.priceMinor !== l.priceMinor || u.stock !== l.stock || u.name !== l.name || u.image !== l.image);
    });
    if (!changed) return;
    store.set((prev) => ({ lines: prev.lines.map((l) => ({ ...l, ...(byId.get(l.variantId) ?? {}) })) }));
  },

  remove(variantId: string) {
    store.set((prev) => ({ lines: prev.lines.filter((l) => l.variantId !== variantId) }));
  },

  clear() {
    store.set({ lines: [] });
  },

  /** Clear this device's bag without touching the account's saved cart (sign-out). */
  clearDevice() {
    cartSyncState.suspended = true;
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
