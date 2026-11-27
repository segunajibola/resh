"use server";

/**
 * Place an order.
 *
 * The browser sends only WHAT it wants (variant ids, quantities, address,
 * chosen payment method, discount code, idempotency key). Everything that
 * matters — prices, stock, discount, delivery fee, totals — is recomputed
 * and enforced inside public.create_order in one database transaction.
 * The signed-in user (if any) comes from the session cookie, never the form.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { PAYMENT_METHODS } from "@/lib/payments/methods";
import { DISCOUNT_ERROR_MESSAGES, type DiscountError, type QuoteIssue } from "@/lib/checkout/types";
import { checkoutSchema, trackSchema } from "@/lib/validation/checkout";
import { fieldErrors, formValues, type FormState } from "@/lib/validation/auth";

export type PlaceOrderResult =
  | { ok: true; token: string; orderNumber: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; issues?: QuoteIssue[] };

type RawIssue = { variant_id: string; code: QuoteIssue["code"]; available: number };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const o = parsed.data;

  if (!PAYMENT_METHODS[o.paymentMethod].implemented) {
    return { ok: false, error: "That payment method isn't available yet. Please choose another." };
  }

  const ip = await clientIp();
  if (!(await rateLimit("checkout-ip", ip, 10, 600)) || !(await rateLimit("checkout-email", o.email, 10, 3600))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes, or order on WhatsApp." };
  }

  const user = await getCurrentUser();

  const { data, error } = await createServiceClient().rpc("create_order", {
    p_order: {
      idempotency_key: o.idempotencyKey,
      user_id: user?.id ?? null,
      email: o.email,
      full_name: o.fullName,
      phone: o.phone,
      address_line1: o.addressLine1,
      address_line2: o.addressLine2 ?? null,
      city: o.city,
      state: o.state,
      delivery_instructions: o.deliveryInstructions ?? null,
      payment_method: o.paymentMethod,
      discount_code: o.discountCode || null,
      items: o.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    },
  });

  if (error) {
    const msg = error.message ?? "";
    if (msg === "cart_issues") {
      let issues: QuoteIssue[] = [];
      try {
        issues = (JSON.parse(error.details ?? "[]") as RawIssue[]).map((i) => ({ variantId: i.variant_id, code: i.code, available: i.available }));
      } catch {}
      return { ok: false, error: "Some items in your bag changed while you were checking out. Please review them.", issues };
    }
    if (msg.startsWith("discount_invalid:")) {
      const reason = msg.split(":")[1] as DiscountError;
      return { ok: false, error: DISCOUNT_ERROR_MESSAGES[reason] ?? "That discount code can't be used.", fieldErrors: { discountCode: DISCOUNT_ERROR_MESSAGES[reason] ?? "Invalid code." } };
    }
    if (msg === "no_delivery_zone") {
      return { ok: false, error: "We don't deliver to that state online yet — please order on WhatsApp.", fieldErrors: { state: "Not available for online orders yet." } };
    }
    if (msg === "payment_method_unavailable") {
      return { ok: false, error: "That payment method isn't available for your delivery area. Please choose another." };
    }
    if (msg === "empty_cart") return { ok: false, error: "Your bag is empty." };
    console.error("[checkout] create_order failed", error);
    return { ok: false, error: "We couldn't place your order. Nothing was charged — please try again." };
  }

  const result = data as unknown as { order_id: string; order_number: string; public_token: string; duplicate: boolean };

  // Optionally remember the address for next time (signed-in customers, first submission only).
  if (o.saveAddress && user && !result.duplicate) {
    const supabase = await createClient();
    const { data: existing } = await supabase.from("addresses").select("id").eq("line1", o.addressLine1).eq("city", o.city).limit(1);
    if (!existing?.length) {
      const { count } = await supabase.from("addresses").select("id", { count: "exact", head: true });
      await supabase.from("addresses").insert({
        user_id: user.id,
        full_name: o.fullName,
        phone: o.phone,
        line1: o.addressLine1,
        line2: o.addressLine2 ?? null,
        city: o.city,
        state: o.state,
        delivery_instructions: o.deliveryInstructions ?? null,
        is_default: (count ?? 0) === 0,
      });
    }
  }

  // Stock changed — refresh statically generated pages (stock badges, sold-out states).
  revalidatePath("/", "layout");

  return { ok: true, token: result.public_token, orderNumber: result.order_number };
}

/** Guest order lookup: order number + email → the order's private page. */
export async function trackOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = trackSchema.safeParse({ orderNumber: formData.get("orderNumber"), email: formData.get("email") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  const ip = await clientIp();
  if (!(await rateLimit("track", ip, 10, 900))) {
    return { status: "error", message: "Too many attempts. Please wait a few minutes.", values: formValues(formData) };
  }

  const { data } = await createServiceClient()
    .from("orders")
    .select("public_token")
    .eq("order_number", parsed.data.orderNumber)
    .eq("email", parsed.data.email)
    .maybeSingle();

  if (!data) {
    return { status: "error", message: "We couldn't find an order with those details. Check the order number and email used at checkout.", values: formValues(formData) };
  }
  redirect(`/order/${data.public_token}`);
}
