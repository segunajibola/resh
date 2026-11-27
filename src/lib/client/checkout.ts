/**
 * Checkout state kept in the browser between the cart and checkout pages:
 *  - the discount code the customer applied;
 *  - an idempotency key for this checkout attempt. It survives refreshes and
 *    retries, so submitting twice can never create two orders. A new key is
 *    created only after an order is placed.
 */
"use client";

import { createPersistedStore } from "@/lib/client/persisted-store";

type CheckoutState = { discountCode: string; idempotencyKey: string };

const isState = (v: unknown): v is CheckoutState =>
  typeof v === "object" && v !== null && typeof (v as CheckoutState).discountCode === "string" && typeof (v as CheckoutState).idempotencyKey === "string";

const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "");

const store = createPersistedStore<CheckoutState>("resh.checkout.v1", { discountCode: "", idempotencyKey: "" }, isState);

export const checkoutActions = {
  setDiscountCode(code: string) {
    store.set((s) => ({ ...s, discountCode: code.trim().toUpperCase() }));
  },
  /** The key for the current attempt (created on first use). */
  idempotencyKey(): string {
    const current = store.get().idempotencyKey;
    if (current) return current;
    const key = newKey();
    store.set((s) => ({ ...s, idempotencyKey: key }));
    return key;
  },
  /** After a successful order: forget the code and start a fresh attempt next time. */
  reset() {
    store.set({ discountCode: "", idempotencyKey: "" });
  },
};

export function useCheckoutState() {
  return store.useValue();
}
