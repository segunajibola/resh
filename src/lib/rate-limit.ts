/**
 * Rate limiting for sensitive actions (login, sign-up, password reset,
 * reviews, newsletter, checkout). Backed by a Postgres fixed-window counter
 * (public.rate_limit_hit), so no extra service is needed.
 */
import "server-only";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/admin";

/** Best-effort client IP. On Vercel, x-forwarded-for is set by the platform. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * Returns true if the action may proceed.
 * Fails OPEN on infrastructure errors (logs them) so a database hiccup never
 * locks every customer out — Supabase Auth has its own limits as a backstop.
 */
export async function rateLimit(action: string, identifier: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const { data, error } = await createServiceClient().rpc("rate_limit_hit", {
      p_key: `${action}:${identifier}`.slice(0, 200),
      p_window_seconds: windowSeconds,
      p_max: max,
    });
    if (error) throw error;
    return data === true;
  } catch (err) {
    console.error(`[rate-limit] ${action} check failed`, err);
    return true;
  }
}
