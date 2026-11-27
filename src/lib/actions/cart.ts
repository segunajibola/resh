"use server";

/**
 * Price the current bag on the server (cart page, checkout summary).
 * Prices, stock, discount and delivery always come from the database —
 * the browser only says which variants and how many.
 *
 * Rate limited (and stricter when a discount code is included) so codes
 * can't be guessed by brute force.
 */
import { getCurrentUser } from "@/lib/auth";
import { quoteCart } from "@/lib/checkout/quote";
import type { Quote } from "@/lib/checkout/types";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { quoteInputSchema } from "@/lib/validation/checkout";

export type QuoteResult = { ok: true; quote: Quote } | { ok: false; error: string };

export async function getCartQuote(input: unknown): Promise<QuoteResult> {
  const parsed = quoteInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Your bag couldn't be read. Please refresh the page." };

  const ip = await clientIp();
  if (!(await rateLimit("quote", ip, 120, 600))) return { ok: false, error: "Too many requests — please wait a moment." };
  if (parsed.data.discountCode && !(await rateLimit("discount-try", ip, 25, 3600))) {
    return { ok: false, error: "Too many discount code attempts. Please try again later." };
  }

  const user = await getCurrentUser();
  try {
    const quote = await quoteCart({
      items: parsed.data.items,
      discountCode: parsed.data.discountCode || null,
      state: parsed.data.state ?? null,
      userId: user?.id ?? null,
      email: user?.email ?? (parsed.data.email?.includes("@") ? parsed.data.email : null),
    });
    return { ok: true, quote };
  } catch (err) {
    console.error(err);
    return { ok: false, error: "We couldn't price your bag just now. Please try again." };
  }
}
