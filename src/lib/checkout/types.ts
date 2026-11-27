/**
 * Cart quote types — the server's authoritative pricing of a cart
 * (public.price_cart). Shared by server actions and client components.
 */

export type QuoteOption = { variantId: string; label: string; price: number; stock: number };

export type QuoteLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  label: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;
  stock: number;
  /** All active sizes of the product — lets the cart switch size. */
  options: QuoteOption[];
};

export type QuoteIssueCode = "unavailable" | "invalid_quantity" | "out_of_stock" | "insufficient_stock";
export type QuoteIssue = { variantId: string; code: QuoteIssueCode; available: number };

export type DiscountError =
  | "invalid"
  | "not_started"
  | "expired"
  | "usage_limit"
  | "min_order"
  | "customer_limit"
  | "not_applicable";

export type Quote = {
  currency: "NGN";
  lines: QuoteLine[];
  issues: QuoteIssue[];
  subtotal: number;
  discount: { code: string | null; amount: number; description: string | null; error: DiscountError | null };
  delivery: {
    zoneId: string | null;
    zoneName: string | null;
    /** null until a state is chosen. */
    fee: number | null;
    freeDeliveryThreshold: number | null;
    daysMin: number | null;
    daysMax: number | null;
    allowsPayOnDelivery: boolean;
    error: "no_zone" | null;
  };
  total: number;
};

export type CartItemInput = { variantId: string; quantity: number };

export const DISCOUNT_ERROR_MESSAGES: Record<DiscountError, string> = {
  invalid: "That code isn't valid.",
  not_started: "That code isn't active yet.",
  expired: "That code has expired.",
  usage_limit: "That code has reached its usage limit.",
  min_order: "Your order doesn't meet the minimum for this code yet.",
  customer_limit: "You've already used this code.",
  not_applicable: "This code doesn't apply to the items in your bag.",
};

export const ISSUE_MESSAGES: Record<QuoteIssueCode, (available: number) => string> = {
  unavailable: () => "No longer available — please remove it.",
  invalid_quantity: () => "Please choose a quantity between 1 and 10.",
  out_of_stock: () => "Sold out — please remove it.",
  insufficient_stock: (n) => `Only ${n} left — please reduce the quantity.`,
};
