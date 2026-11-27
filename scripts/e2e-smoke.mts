/**
 * End-to-end smoke test in a real (headless) Chrome against a running build:
 *
 *   npm run build && npm start          # in one terminal (port 3000)
 *   npm run test:e2e                     # in another
 *
 * Env: E2E_BASE_URL (default http://localhost:3000), CHROME_PATH (default: Windows Chrome).
 * Creates a throwaway confirmed customer via the admin API and deletes it at the end.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let failures = 0;
const expect = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- Minimal Chrome DevTools Protocol driver ----------
const profile = mkdtempSync(join(tmpdir(), "resh-e2e-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });

let target: { webSocketDebuggerUrl: string } | undefined;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((t) => t.type === "page");
  } catch {}
}
if (!target) throw new Error("Chrome did not start");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let seq = 0;
const pending = new Map<number, (m: { result?: { result?: { value?: unknown } } }) => void>();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)!(m);
    pending.delete(m.id);
  }
});
// Every DevTools call times out (instead of hanging the whole run if Chrome stalls).
const send = (method: string, params: object = {}, timeoutMs = 20000) =>
  new Promise<{ result?: { result?: { value?: unknown } } }>((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP ${method} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    pending.set(id, (m) => {
      clearTimeout(timer);
      resolve(m);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async <T,>(expr: string): Promise<T> =>
  (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value as T;
const goto = async (path: string, wait = 2500) => {
  try {
    await send("Page.navigate", { url: BASE + path });
  } catch {
    // One retry if the navigation stalled (seen occasionally with headless Chrome on Windows).
    await send("Page.stopLoading").catch(() => {});
    await send("Page.navigate", { url: BASE + path });
  }
  await sleep(wait);
};
const currentPath = () => evaluate<string>("location.pathname + location.search");
const text = (sel: string) => evaluate<string>(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`);
const fillSel = (selector: string, value: string) =>
  evaluate<boolean>(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    return true;
  })()`);
const fill = (name: string, value: string) => fillSel(`[name="${name}"]`, value);
const clickText = (sel: string, label: string) =>
  evaluate<boolean>(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.textContent.trim() === ${JSON.stringify(label)}); if (!el) return false; el.click(); return true })()`);
const waitFor = async (expr: string, ms = 8000) => {
  for (let t = 0; t < ms; t += 250) {
    if (await evaluate<boolean>(`Boolean(${expr})`)) return true;
    await sleep(250);
  }
  return false;
};
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

// ---------- Fixtures ----------
const stamp = Date.now();
const email = `e2e-${stamp}@example.com`;
const password = `E2e-${stamp}-pw`;
const { data: created, error: createErr } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Ada Okafor" } });
if (createErr) throw createErr;
const userId = created.user.id;

try {
  console.log(`E2E smoke test against ${BASE}\n`);

  console.log("Catalogue");
  await goto("/");
  expect("homepage shows best sellers from the database", (await text("#bestsellers-heading")) !== "" && (await evaluate<number>("document.querySelectorAll('article').length")) >= 8);
  await goto("/shop?category=perfume-oils&sort=price-asc");
  const prices = await evaluate<number[]>(`[...document.querySelectorAll('article')].map(a => Number((a.innerText.match(/₦([\\d,]+)/)||[])[1]?.replace(/,/g,'')))`);
  expect("shop filter + price sort work", prices.length > 0 && prices.every((p, i) => i === 0 || p >= prices[i - 1]), JSON.stringify(prices));
  await goto("/products/velvet-rose");
  expect("product page renders", (await text("h1")) === "Velvet Rose");

  console.log("\nGuest checkout");
  {
    const guestEmail = `guest-${stamp}@example.com`;
    const { data: v } = await service.from("product_variants").select("id, stock, price").eq("sku", "VELVET-ROSE-6ML").single();
    const stockBefore = v!.stock as number;
    await goto("/products/velvet-rose", 3500);
    await evaluate(`[...document.querySelectorAll('[role=radio]')].find(b => b.textContent.trim() === '6ml')?.click()`);
    await sleep(200);
    await clickText("button", "Add to bag");
    await sleep(800);
    await goto("/cart", 4000);
    expect("bag page lists the item with server price", await waitFor(`document.body.innerText.includes('Velvet Rose') && document.body.innerText.includes('₦14,500')`));
    await fillSel("#discount-code", "welcome10");
    await clickText("button[type=submit]", "Apply");
    expect("discount code applies (10% → −₦1,450)", await waitFor(`document.body.innerText.includes('WELCOME10') && document.body.innerText.includes('−₦1,450')`));
    await clickText("a", "Checkout");
    await waitFor(`location.pathname === '/checkout'`);
    expect("checkout loads the bag", await waitFor(`document.body.innerText.includes('Your order') && document.body.innerText.includes('Velvet Rose')`));
    await fill("fullName", "Guest Tester");
    await fill("email", guestEmail);
    await fill("phone", "08031234567");
    await fill("addressLine1", "5 Ademola Adetokunbo Crescent");
    await fill("city", "Wuse 2");
    await fillSel("#co-state", "Lagos");
    expect("pay on delivery unavailable for Lagos (zone rule)", await waitFor(`document.querySelector('input[value=pay_on_delivery]')?.disabled === true`));
    await fillSel("#co-state", "FCT (Abuja)");
    expect("Abuja delivery fee shown (₦2,500)", await waitFor(`document.body.innerText.includes('Abuja (FCT)') && document.body.innerText.includes('₦2,500')`));
    expect("pay on delivery available for Abuja", await waitFor(`document.querySelector('input[value=pay_on_delivery]')?.disabled === false`));
    await evaluate(`document.querySelector('input[value=pay_on_delivery]').click()`);
    expect("button shows the server total (₦14,500 − ₦1,450 + ₦2,500 = ₦15,550)", await waitFor(`[...document.querySelectorAll('button[type=submit]')].some(b => b.textContent.includes('₦15,550'))`));
    await evaluate(`[...document.querySelectorAll('button[type=submit]')].find(b => b.textContent.includes('Place order')).click()`);
    expect("order placed → confirmation page", await waitFor(`location.pathname.startsWith('/order/') && document.body.innerText.includes('Thank you for your order')`, 15000));
    const orderNumber = (await text("main .eyebrow")).replace("Order ", "").trim();
    const { data: placed } = await service.from("orders").select("id, total, payment_status, user_id").eq("email", guestEmail).single();
    expect("order stored with correct total, guest, pay-on-delivery", placed?.total === 15550_00 && placed?.user_id === null && placed?.payment_status === "pay_on_delivery", JSON.stringify(placed));
    expect("stock reduced by one", (await service.from("product_variants").select("stock").eq("id", v!.id).single()).data?.stock === stockBefore - 1);
    expect("bag emptied after ordering", (await evaluate<string>(`localStorage.getItem('resh.cart.v2') ?? ''`)).includes('"lines":[]'));

    await goto("/track");
    await fill("orderNumber", orderNumber.toLowerCase());
    await fill("email", guestEmail.toUpperCase());
    await clickText("button[type=submit]", "Find my order");
    expect("track-order finds it by number + email", await waitFor(`location.pathname.startsWith('/order/') && document.body.innerText.includes(${JSON.stringify(orderNumber)})`));

    // Clean up: remove the test order and give the stock + code usage back.
    if (placed) {
      await service.from("inventory_movements").delete().eq("order_id", placed.id);
      await service.from("orders").delete().eq("id", placed.id);
      await service.from("product_variants").update({ stock: stockBefore }).eq("id", v!.id);
      const { data: code } = await service.from("discounts").select("id, times_used").eq("code", "WELCOME10").single();
      if (code && code.times_used > 0) await service.from("discounts").update({ times_used: code.times_used - 1 }).eq("id", code.id);
    }
  }

  console.log("\nAuthentication");
  await goto("/account");
  expect("logged-out /account redirects to sign-in", (await currentPath()).startsWith("/login?next=%2Faccount"));
  await fill("email", email);
  await fill("password", "wrong-password-1");
  await clickText("button[type=submit]", "Sign in");
  expect("wrong password shows a generic error", await waitFor(`document.querySelector('[role=alert]')?.textContent.includes('Incorrect email or password')`));
  expect("email is kept after a failed attempt", (await evaluate<string>(`document.querySelector('[name=email]').value`)) === email);
  await fill("password", password);
  await clickText("button[type=submit]", "Sign in");
  expect("correct password signs in and returns to /account", await waitFor(`location.pathname === '/account'`));
  expect("greets the customer by name", (await text("h1")).includes("Ada"));

  console.log("\nAccount");
  await fill("phone", "+234 803 000 0000");
  await clickText("button[type=submit]", "Save details");
  expect("profile saves", await waitFor(`document.querySelector('[role=status]')?.textContent.includes('saved')`));
  const { data: prof } = await service.from("profiles").select("phone").eq("id", userId).single();
  expect("phone stored in database", prof?.phone === "+234 803 000 0000");

  await goto("/account/addresses/new");
  await fill("line1", "12 Aminu Kano Crescent");
  await fill("city", "Wuse 2");
  await evaluate(`(() => { const s = document.querySelector('[name=state]'); s.value = 'FCT (Abuja)'; return true })()`);
  await clickText("button[type=submit]", "Save address");
  expect("address saves and is default", await waitFor(`location.pathname === '/account/addresses' && document.body.innerText.includes('12 Aminu Kano Crescent') && document.body.innerText.includes('DEFAULT')`));

  console.log("\nWishlist sync");
  await goto("/products/oud-noir", 3500);
  await evaluate(`document.querySelector('button[aria-label^="Save Oud Noir"]')?.click()`);
  await sleep(1500);
  const { data: wl } = await service.from("wishlists").select("id, wishlist_items ( product_id )").eq("user_id", userId).single();
  expect("saving a product writes to the account wishlist", (wl?.wishlist_items?.length ?? 0) === 1);
  await clickText("button", "Add to bag");
  await sleep(1500);
  const { data: cartRow } = await service.from("carts").select("cart_items ( quantity )").eq("user_id", userId).single();
  expect("adding to the bag writes to the account cart", (cartRow?.cart_items?.length ?? 0) === 1);
  await goto("/account");
  await clickText("button", "Sign out");
  await waitFor(`location.pathname === '/'`);
  await sleep(1000);
  expect("sign-out clears the device wishlist", (await evaluate<string>(`localStorage.getItem('resh.wishlist.v2') ?? ''`)).includes('"items":[]'));
  expect("sign-out clears the device bag", (await evaluate<string>(`localStorage.getItem('resh.cart.v2') ?? ''`)).includes('"lines":[]'));
  await goto("/login");
  await fill("email", email);
  await fill("password", password);
  await clickText("button[type=submit]", "Sign in");
  await waitFor(`location.pathname === '/account'`);
  await goto("/wishlist", 3500);
  expect("signing back in restores the wishlist", await waitFor(`document.body.innerText.includes('Oud Noir')`));
  expect("signing back in restores the bag", await waitFor(`(localStorage.getItem('resh.cart.v2') ?? '').includes('oud-noir')`));

  console.log("\nReviews");
  await goto("/products/amber-dusk", 3500);
  expect("signed-in customer sees 'Write a review'", await waitFor(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Write a review')`));
  await clickText("button", "Write a review");
  await sleep(300);
  await evaluate(`document.querySelector('[aria-label="4 stars"]').click()`);
  await sleep(200);
  await fill("title", "Warm and lovely");
  await fill("body", "Beautiful amber, lasts all evening.");
  await clickText("button[type=submit]", "Submit review");
  expect("review submits", await waitFor(`document.body.innerText.includes('will appear once it has been approved')`));
  const { data: rev } = await service.from("reviews").select("status, author_name, verified_purchase").eq("user_id", userId).single();
  expect("stored as pending, with privacy-safe name, not verified", rev?.status === "pending" && rev?.author_name === "Ada O." && rev?.verified_purchase === false, JSON.stringify(rev));
} catch (err) {
  console.error("\nE2E run aborted:", err);
  failures++;
} finally {
  await service.from("reviews").delete().eq("user_id", userId);
  await service.auth.admin.deleteUser(userId);
  ws.close();
  chrome.kill();
  await sleep(500);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) FAILED.`}`);
  process.exit(failures === 0 ? 0 : 1);
}
