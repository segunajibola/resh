/**
 * Server-side cart pricing. Wraps public.price_cart (service role only),
 * which is the single source of truth used by the cart, the checkout
 * summary and order creation.
 */
import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import type { CartItemInput, DiscountError, Quote, QuoteIssue, QuoteLine } from "./types";

type RawLine = {
  variant_id: string;
  product_id: string;
  slug: string;
  name: string;
  brand: string;
  label: string;
  sku: string;
  image_url: string | null;
  unit_price: number;
  compare_at_price: number | null;
  quantity: number;
  line_total: number;
  stock: number;
  options: { variant_id: string; label: string; price: number; stock: number }[];
};

type RawQuote = {
  lines: RawLine[];
  issues: { variant_id: string; code: QuoteIssue["code"]; available: number }[];
  subtotal: number;
  total: number;
  discount: { code: string | null; amount: number; description: string | null; error: DiscountError | null };
  delivery: {
    zone_id: string | null;
    zone_name: string | null;
    fee: number | null;
    free_delivery_threshold: number | null;
    days_min: number | null;
    days_max: number | null;
    allows_pay_on_delivery: boolean;
    error: "no_zone" | null;
  };
};

const toLine = (l: RawLine): QuoteLine => ({
  variantId: l.variant_id,
  productId: l.product_id,
  slug: l.slug,
  name: l.name,
  brand: l.brand,
  label: l.label,
  sku: l.sku,
  imageUrl: l.image_url,
  unitPrice: Number(l.unit_price),
  compareAtPrice: l.compare_at_price != null ? Number(l.compare_at_price) : null,
  quantity: l.quantity,
  lineTotal: Number(l.line_total),
  stock: l.stock,
  options: l.options.map((o) => ({ variantId: o.variant_id, label: o.label, price: Number(o.price), stock: o.stock })),
});

export async function quoteCart(input: {
  items: CartItemInput[];
  discountCode?: string | null;
  state?: string | null;
  userId?: string | null;
  email?: string | null;
}): Promise<Quote> {
  const { data, error } = await createServiceClient().rpc("price_cart", {
    p_items: input.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_discount_code: input.discountCode || undefined,
    p_state: input.state || undefined,
    p_user_id: input.userId || undefined,
    p_email: input.email || undefined,
  });
  if (error) throw new Error(`[quote] price_cart failed: ${error.message}`);
  const q = data as unknown as RawQuote;

  return {
    currency: "NGN",
    lines: q.lines.map(toLine),
    issues: q.issues.map((i) => ({ variantId: i.variant_id, code: i.code, available: i.available })),
    subtotal: Number(q.subtotal),
    total: Number(q.total),
    discount: {
      code: q.discount.code,
      amount: Number(q.discount.amount),
      description: q.discount.description,
      error: q.discount.error,
    },
    delivery: {
      zoneId: q.delivery.zone_id,
      zoneName: q.delivery.zone_name,
      fee: q.delivery.fee != null ? Number(q.delivery.fee) : null,
      freeDeliveryThreshold: q.delivery.free_delivery_threshold != null ? Number(q.delivery.free_delivery_threshold) : null,
      daysMin: q.delivery.days_min,
      daysMax: q.delivery.days_max,
      allowsPayOnDelivery: q.delivery.allows_pay_on_delivery,
      error: q.delivery.error,
    },
  };
}
