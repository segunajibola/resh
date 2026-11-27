/**
 * Row Level Security / authorization test suite — runs against a REAL
 * Supabase project (the one in .env.local):
 *
 *   npm run test:rls
 *
 * Creates two throwaway customers + a draft product, checks what anonymous
 * visitors and each customer can and cannot do, then deletes everything it
 * created. Exits non-zero if any check fails.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !anonKey || !serviceKey) throw new Error("Missing Supabase env vars (.env.local)");

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, serviceKey, opts);
const anon = createClient(url, anonKey, opts);

let failures = 0;
function expect(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

const stamp = Date.now();
const password = `Test-${stamp}-pw1`;
const created: { users: string[]; productId?: string } = { users: [] };

async function makeUser(tag: string): Promise<{ id: string; client: SupabaseClient }> {
  const email = `rls-${tag}-${stamp}@example.com`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Test ${tag}` } });
  if (error) throw error;
  created.users.push(data.user.id);
  const client = createClient(url, anonKey, opts);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client };
}

try {
  console.log(`RLS tests against ${new URL(url).host}\n`);

  // ---------- Fixtures ----------
  const { data: anyProduct } = await service.from("products").select("id, brand_id, category_id").eq("status", "published").limit(1).single();
  if (!anyProduct) throw new Error("No published products — run `npm run db:seed` first.");
  const { data: draft, error: draftErr } = await service
    .from("products")
    .insert({ slug: `rls-draft-${stamp}`, name: "RLS Draft", brand_id: anyProduct.brand_id, category_id: anyProduct.category_id, status: "draft" })
    .select("id")
    .single();
  if (draftErr) throw draftErr;
  created.productId = draft.id;
  await service.from("product_variants").insert({ product_id: draft.id, sku: `RLS-${stamp}`, label: "10ml", price: 100000, stock: 5 });

  const a = await makeUser("a");
  const b = await makeUser("b");

  console.log("Anonymous visitor");
  {
    const { data } = await anon.from("products").select("id, status");
    expect("sees published products", (data ?? []).length > 0);
    expect("cannot see draft products", !(data ?? []).some((p) => p.id === draft.id || p.status !== "published"));
    const { data: v } = await anon.from("product_variants").select("id").eq("product_id", draft.id);
    expect("cannot see draft product variants", (v ?? []).length === 0);
    const { data: search } = await anon.rpc("search_products", { p_query: "RLS Draft" });
    expect("search_products hides drafts", (search ?? []).length === 0);
    for (const t of ["profiles", "addresses", "orders", "payments", "discounts", "newsletter_subscribers", "rate_limits", "inventory_movements"]) {
      const { data } = await anon.from(t).select("*").limit(1);
      expect(`cannot read ${t}`, (data ?? []).length === 0);
    }
    const { error: nlErr } = await anon.from("newsletter_subscribers").insert({ email: `rls-${stamp}@example.com` });
    expect("can subscribe to newsletter", !nlErr, nlErr?.message);
    const { error: nlBad } = await anon.from("newsletter_subscribers").insert({ email: `rls2-${stamp}@example.com`, is_active: false });
    expect("cannot set newsletter columns other than email/source", Boolean(nlBad));
    const { error: rlErr } = await anon.rpc("rate_limit_hit", { p_key: "x", p_window_seconds: 60, p_max: 1 });
    expect("cannot call rate_limit_hit", Boolean(rlErr));
    const { error: prodWrite } = await anon.from("products").update({ name: "hacked" }).eq("id", anyProduct.id).select();
    const { data: still } = await service.from("products").select("name").eq("id", anyProduct.id).single();
    expect("cannot modify products", still?.name !== "hacked", prodWrite?.message);
    const { data: settings } = await anon.from("store_settings").select("store_name").single();
    expect("can read store settings", Boolean(settings));
    const { error: settingsWrite } = await anon.from("store_settings").update({ store_name: "hacked" }).eq("id", true).select();
    const { data: s2 } = await service.from("store_settings").select("store_name").single();
    expect("cannot modify store settings", s2?.store_name !== "hacked", settingsWrite?.message);
  }

  console.log("\nCustomer accounts");
  {
    const { data: profA } = await a.client.from("profiles").select("id, full_name, role");
    expect("profile created on sign-up (trigger)", profA?.length === 1 && profA[0].full_name === "Test a");
    expect("sees only own profile", profA?.length === 1 && profA[0].id === a.id);
    const { error: roleErr } = await a.client.from("profiles").update({ role: "admin" }).eq("id", a.id);
    const { data: roleNow } = await service.from("profiles").select("role").eq("id", a.id).single();
    expect("cannot make themself admin", roleNow?.role === "customer", roleErr ? "" : "no error returned");
    const { error: nameErr } = await a.client.from("profiles").update({ full_name: "Test A Renamed" }).eq("id", a.id);
    expect("can update own name", !nameErr, nameErr?.message);
    await b.client.from("profiles").update({ full_name: "pwned" }).eq("id", a.id);
    const { data: nameNow } = await service.from("profiles").select("full_name").eq("id", a.id).single();
    expect("cannot update another customer's profile", nameNow?.full_name === "Test A Renamed");

    const { data: addr, error: addrErr } = await a.client
      .from("addresses")
      .insert({ user_id: a.id, full_name: "Test A", phone: "08000000000", line1: "1 Test Street", city: "Abuja", state: "FCT (Abuja)" })
      .select("id")
      .single();
    expect("can add own address", !addrErr, addrErr?.message);
    const { data: bSees } = await b.client.from("addresses").select("id").eq("id", addr?.id ?? "");
    expect("other customers can't see it", (bSees ?? []).length === 0);
    const { error: forgeErr } = await b.client
      .from("addresses")
      .insert({ user_id: a.id, full_name: "Forged", phone: "08000000000", line1: "1 Forged Street", city: "Abuja", state: "FCT (Abuja)" });
    expect("cannot create an address for someone else", Boolean(forgeErr));

    const { data: wlA } = await a.client.from("wishlists").select("id").single();
    expect("wishlist created on sign-up (trigger)", Boolean(wlA));
    const { error: wlOwn } = await a.client.from("wishlist_items").insert({ wishlist_id: wlA!.id, product_id: anyProduct.id });
    expect("can add to own wishlist", !wlOwn, wlOwn?.message);
    const { error: wlOther } = await b.client.from("wishlist_items").insert({ wishlist_id: wlA!.id, product_id: anyProduct.id });
    expect("cannot add to someone else's wishlist", Boolean(wlOther));
    const { data: wlPeek } = await b.client.from("wishlist_items").select("product_id").eq("wishlist_id", wlA!.id);
    expect("cannot read someone else's wishlist", (wlPeek ?? []).length === 0);

    const { data: orders } = await a.client.from("orders").select("id");
    expect("sees no orders they don't own", (orders ?? []).length === 0);
    const { error: orderInsert } = await a.client.from("orders").insert({
      idempotency_key: crypto.randomUUID(), email: "x@example.com", full_name: "X", phone: "08000000000",
      address_line1: "x", city: "x", state: "x", payment_method: "paystack", subtotal: 0, total: 0, payment_status: "paid",
    });
    expect("cannot create orders directly (server-only)", Boolean(orderInsert));

    // An order placed (by the server) for customer A.
    const { data: placed } = await service
      .from("orders")
      .insert({
        idempotency_key: crypto.randomUUID(), user_id: a.id, email: "a@example.com", full_name: "Test A", phone: "08000000000",
        address_line1: "1 Test Street", city: "Abuja", state: "FCT (Abuja)", payment_method: "pay_on_delivery",
        subtotal: 1000, total: 1000,
      })
      .select("id")
      .single();
    const { data: ownOrders } = await a.client.from("orders").select("id, public_token");
    expect("customer sees their own order", ownOrders?.length === 1 && ownOrders[0].id === placed?.id);
    const { data: otherOrders } = await b.client.from("orders").select("id").eq("id", placed?.id ?? "");
    expect("other customers can't see it", (otherOrders ?? []).length === 0);
    const { data: anonOrders } = await anon.from("orders").select("id").eq("id", placed?.id ?? "");
    expect("anonymous visitors can't see it", (anonOrders ?? []).length === 0);
    await a.client.from("orders").update({ payment_status: "paid", total: 0 }).eq("id", placed?.id ?? "");
    const { data: after } = await service.from("orders").select("payment_status, total").eq("id", placed?.id ?? "").single();
    expect("customer can't mark their order paid or change totals", after?.payment_status === "pending" && after?.total === 1000);
    if (placed) await service.from("orders").delete().eq("id", placed.id);
  }

  console.log("\nReviews");
  {
    const { data: rev, error: revErr } = await a.client
      .from("reviews")
      .insert({ product_id: anyProduct.id, author_name: "Test A.", rating: 5, title: "Lovely", body: "A lovely test review body." })
      .select("id, status, verified_purchase")
      .single();
    expect("customer can submit a review", !revErr, revErr?.message);
    expect("review starts pending", rev?.status === "pending");
    expect("not marked verified without a purchase", rev?.verified_purchase === false);
    const { error: dupErr } = await a.client
      .from("reviews")
      .insert({ product_id: anyProduct.id, author_name: "Test A.", rating: 4, title: "Again", body: "Trying to review twice." });
    expect("cannot review the same product twice", dupErr?.code === "23505", dupErr?.message);
    const { error: selfApprove } = await a.client
      .from("reviews")
      .insert({ product_id: draft.id, author_name: "X", rating: 5, title: "Hi", body: "Self-approved review!!", status: "approved" });
    expect("cannot self-approve (column not writable)", Boolean(selfApprove));
    await a.client.from("reviews").update({ status: "approved" }).eq("id", rev?.id ?? "");
    const { data: revNow } = await service.from("reviews").select("status").eq("id", rev?.id ?? "").single();
    expect("cannot approve own review via update", revNow?.status === "pending");
    const { data: pub } = await anon.from("reviews").select("id").eq("id", rev?.id ?? "");
    expect("pending review is not public", (pub ?? []).length === 0);
  }

  console.log("\nAdmin");
  {
    await service.from("profiles").update({ role: "admin" }).eq("id", b.id);
    const { data: allProfiles } = await b.client.from("profiles").select("id").in("id", [a.id, b.id]);
    expect("admin can read customer profiles", (allProfiles ?? []).length === 2);
    const { data: drafts } = await b.client.from("products").select("id").eq("id", draft.id);
    expect("admin can see drafts", (drafts ?? []).length === 1);
    const { data: pending } = await b.client.from("reviews").update({ status: "approved" }).eq("product_id", anyProduct.id).eq("author_name", "Test A.").select("status");
    expect("admin can approve reviews", pending?.[0]?.status === "approved");
    const { data: rated } = await service.from("products").select("rating_count").eq("id", anyProduct.id).single();
    expect("approved review updates product rating (trigger)", (rated?.rating_count ?? 0) > 0);
  }
} catch (err) {
  console.error("\nTest run aborted:", err);
  failures++;
} finally {
  // ---------- Clean-up ----------
  await service.from("reviews").delete().like("author_name", "Test %");
  await service.from("newsletter_subscribers").delete().like("email", `rls%-${stamp}@example.com`);
  if (created.productId) await service.from("products").delete().eq("id", created.productId);
  for (const id of created.users) await service.auth.admin.deleteUser(id);
  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) FAILED.`}`);
  process.exit(failures === 0 ? 0 : 1);
}
