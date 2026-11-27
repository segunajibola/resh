/**
 * Checkout / order-creation test suite — runs against the real database
 * functions (price_cart, create_order) in the Supabase project in .env.local:
 *
 *   npm run test:checkout
 *
 * Uses its OWN throwaway product, variants and discount codes (demo stock is
 * never touched) and removes everything it created at the end.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const service = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

let failures = 0;
const expect = (name: string, ok: boolean, detail: unknown = "") => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${!ok && detail !== "" ? ` — ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
  if (!ok) failures++;
};

const stamp = Date.now();
const created = { productId: "", discountIds: [] as string[], orderIds: [] as string[] };
type Quote = {
  subtotal: number;
  total: number;
  lines: { variant_id: string; line_total: number }[];
  issues: { variant_id: string; code: string; available: number }[];
  discount: { amount: number; error: string | null };
  delivery: { zone_name: string | null; fee: number | null; allows_pay_on_delivery: boolean; error: string | null };
};

async function price(items: { variant_id: string; quantity: number }[], extra: Record<string, unknown> = {}) {
  const { data, error } = await service.rpc("price_cart", { p_items: items, ...extra });
  if (error) throw error;
  return data as unknown as Quote;
}

const baseOrder = (items: { variant_id: string; quantity: number }[], over: Record<string, unknown> = {}) => ({
  idempotency_key: crypto.randomUUID(),
  user_id: null,
  email: `checkout-test-${stamp}@example.com`,
  full_name: "Checkout Test",
  phone: "08000000000",
  address_line1: "1 Test Close",
  city: "Wuse",
  state: "FCT (Abuja)",
  payment_method: "pay_on_delivery",
  items,
  ...over,
});

async function order(payload: Record<string, unknown>) {
  const res = await service.rpc("create_order", { p_order: payload });
  const d = res.data as { order_id: string; duplicate: boolean; total: number } | null;
  if (d?.order_id && !created.orderIds.includes(d.order_id)) created.orderIds.push(d.order_id);
  return res as { data: typeof d; error: { message: string } | null };
}

const stockOf = async (id: string) => (await service.from("product_variants").select("stock").eq("id", id).single()).data!.stock as number;

try {
  console.log(`Checkout tests against ${new URL(url).host}\n`);

  // ---------- Fixtures ----------
  const { data: brand } = await service.from("brands").select("id").limit(1).single();
  const { data: cat } = await service.from("categories").select("id").limit(1).single();
  const { data: product, error: pErr } = await service
    .from("products")
    .insert({ slug: `zz-checkout-test-${stamp}`, name: "ZZ Checkout Test", brand_id: brand!.id, category_id: cat!.id, status: "published" })
    .select("id")
    .single();
  if (pErr) throw pErr;
  created.productId = product.id;
  const { data: variants } = await service
    .from("product_variants")
    .insert([
      { product_id: product.id, sku: `ZZT-A-${stamp}`, label: "6ml", price: 10000_00, stock: 5 },
      { product_id: product.id, sku: `ZZT-B-${stamp}`, label: "12ml", price: 30000_00, stock: 1 },
    ])
    .select("id, label");
  const A = variants!.find((v) => v.label === "6ml")!.id;
  const B = variants!.find((v) => v.label === "12ml")!.id;

  const { data: pct } = await service
    .from("discounts")
    .insert({ code: `ZZPCT${stamp % 100000}`, type: "percentage", value: 20, min_order_amount: 15000_00, usage_limit_per_customer: 1 })
    .select("id, code")
    .single();
  const { data: fixed } = await service
    .from("discounts")
    .insert({ code: `ZZFIX${stamp % 100000}`, type: "fixed", value: 50000_00, scope: "products" })
    .select("id, code")
    .single();
  const { data: expired } = await service
    .from("discounts")
    .insert({ code: `ZZOLD${stamp % 100000}`, type: "fixed", value: 1000_00, starts_at: "2020-01-01", expires_at: "2020-02-01" })
    .select("id, code")
    .single();
  created.discountIds.push(pct!.id, fixed!.id, expired!.id);
  await service.from("discount_products").insert({ discount_id: fixed!.id, product_id: product.id });

  console.log("Pricing (price_cart)");
  {
    const q = await price([{ variant_id: A, quantity: 2 }]);
    expect("subtotal from database prices (2 × ₦10,000)", q.subtotal === 20000_00, q.subtotal);
    const dup = await price([{ variant_id: A, quantity: 1 }, { variant_id: A, quantity: 1 }]);
    expect("duplicate lines are merged", dup.lines.length === 1 && dup.subtotal === 20000_00);
    const over = await price([{ variant_id: A, quantity: 6 }]);
    expect("flags quantity above stock", over.issues[0]?.code === "insufficient_stock" && over.issues[0]?.available === 5, over.issues);
    const bogus = await price([{ variant_id: crypto.randomUUID(), quantity: 1 }]);
    expect("flags unknown variants", bogus.issues[0]?.code === "unavailable");

    const d1 = await price([{ variant_id: A, quantity: 2 }], { p_discount_code: pct!.code.toLowerCase() });
    expect("percentage code (case-insensitive) → 20% off", d1.discount.amount === 4000_00 && d1.discount.error === null, d1.discount);
    const d2 = await price([{ variant_id: A, quantity: 1 }], { p_discount_code: pct!.code });
    expect("minimum order enforced", d2.discount.error === "min_order" && d2.discount.amount === 0, d2.discount);
    const d3 = await price([{ variant_id: A, quantity: 2 }], { p_discount_code: fixed!.code });
    expect("fixed discount capped at eligible amount", d3.discount.amount === 20000_00, d3.discount);
    const d4 = await price([{ variant_id: A, quantity: 1 }], { p_discount_code: expired!.code });
    expect("expired code rejected", d4.discount.error === "expired", d4.discount);
    const d5 = await price([{ variant_id: A, quantity: 1 }], { p_discount_code: "NOPE123" });
    expect("unknown code rejected", d5.discount.error === "invalid");

    const abuja = await price([{ variant_id: A, quantity: 1 }], { p_state: "FCT (Abuja)" });
    expect("state-specific zone chosen (Abuja)", abuja.delivery.zone_name === "Abuja (FCT)" && abuja.delivery.fee === 2500_00, abuja.delivery);
    expect("total = subtotal − discount + delivery", abuja.total === 10000_00 + 2500_00, abuja.total);
    const abujaBig = await price([{ variant_id: A, quantity: 5 }, { variant_id: B, quantity: 1 }], { p_state: "FCT (Abuja)" });
    expect("free delivery over the zone threshold", abujaBig.delivery.fee === 0, abujaBig.delivery);
    const kano = await price([{ variant_id: A, quantity: 1 }], { p_state: "Kano" });
    expect("other states fall back to the catch-all zone", kano.delivery.zone_name === "Rest of Nigeria", kano.delivery);
    expect("pay on delivery only where the zone allows it", abuja.delivery.allows_pay_on_delivery && !kano.delivery.allows_pay_on_delivery);
  }

  console.log("\nAccess control");
  {
    const { error: e1 } = await anon.rpc("price_cart", { p_items: [{ variant_id: A, quantity: 1 }], p_discount_code: pct!.code });
    expect("browsers can't call price_cart directly (no code probing)", Boolean(e1));
    const { error: e2 } = await anon.rpc("create_order", { p_order: baseOrder([{ variant_id: A, quantity: 1 }]) });
    expect("browsers can't call create_order directly", Boolean(e2));
  }

  console.log("\nOrder creation (create_order)");
  {
    const before = await stockOf(A);
    const payload = baseOrder([{ variant_id: A, quantity: 2 }], { discount_code: pct!.code });
    const first = await order(payload);
    expect("order created", Boolean(first.data?.order_id) && !first.error, first.error?.message);
    expect("total charged matches server pricing (₦20,000 − 20% + ₦2,500)", first.data?.total === 16000_00 + 2500_00, first.data?.total);
    expect("stock decremented", (await stockOf(A)) === before - 2);

    const again = await order(payload);
    expect("same idempotency key → same order, no second charge", again.data?.order_id === first.data?.order_id && again.data?.duplicate === true);
    expect("stock decremented only once", (await stockOf(A)) === before - 2);

    const { data: o } = await service
      .from("orders")
      .select("status, payment_status, discount_amount, delivery_fee, items:order_items(product_name, variant_label, unit_price, quantity, line_total), history:order_status_history(note)")
      .eq("id", first.data!.order_id)
      .single();
    expect("order + payment statuses are independent (pending / pay_on_delivery)", o?.status === "pending" && o?.payment_status === "pay_on_delivery");
    expect("item snapshot stored", o?.items?.[0]?.product_name === "ZZ Checkout Test" && o?.items?.[0]?.variant_label === "6ml" && o?.items?.[0]?.unit_price === 10000_00);
    expect("status history recorded", o?.history?.[0]?.note === "Order placed");
    const { data: mv } = await service.from("inventory_movements").select("change, reason").eq("order_id", first.data!.order_id);
    expect("inventory movement recorded", mv?.[0]?.change === -2 && mv?.[0]?.reason === "sale");
    const { data: usage } = await service.from("discount_usage").select("amount").eq("order_id", first.data!.order_id);
    expect("discount usage recorded", usage?.[0]?.amount === 4000_00);

    const reuse = await order(baseOrder([{ variant_id: A, quantity: 2 }], { discount_code: pct!.code }));
    expect("per-customer discount limit enforced", reuse.error?.message === "discount_invalid:customer_limit", reuse.error?.message);

    const tooMany = await order(baseOrder([{ variant_id: A, quantity: 4 }]));
    expect("can't order more than in stock", tooMany.error?.message === "cart_issues", tooMany.error?.message);

    const lagos = await order(baseOrder([{ variant_id: A, quantity: 1 }], { state: "Lagos" }));
    expect("pay on delivery refused where the zone disallows it", lagos.error?.message === "payment_method_unavailable", lagos.error?.message);
    const paystack = await order(baseOrder([{ variant_id: A, quantity: 1 }], { payment_method: "paystack" }));
    expect("disabled payment methods refused", paystack.error?.message === "payment_method_unavailable", paystack.error?.message);

    // Two customers race for the last 12ml bottle.
    const [r1, r2] = await Promise.all([
      order(baseOrder([{ variant_id: B, quantity: 1 }], { email: `race1-${stamp}@example.com` })),
      order(baseOrder([{ variant_id: B, quantity: 1 }], { email: `race2-${stamp}@example.com` })),
    ]);
    const wins = [r1, r2].filter((r) => r.data?.order_id && !r.error).length;
    expect("last unit can only be sold once (row locking)", wins === 1 && (await stockOf(B)) === 0, { wins, errors: [r1.error?.message, r2.error?.message] });
  }
} catch (err) {
  console.error("\nTest run aborted:", err);
  failures++;
} finally {
  // Movements reference orders with ON DELETE SET NULL — remove them first, then orders (items/usage/history cascade).
  if (created.orderIds.length) {
    await service.from("inventory_movements").delete().in("order_id", created.orderIds);
    await service.from("orders").delete().in("id", created.orderIds);
  }
  if (created.discountIds.length) await service.from("discounts").delete().in("id", created.discountIds);
  if (created.productId) await service.from("products").delete().eq("id", created.productId);
  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) FAILED.`}`);
  process.exit(failures === 0 ? 0 : 1);
}
