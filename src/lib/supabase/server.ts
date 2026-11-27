/**
 * Supabase client that acts AS THE LOGGED-IN USER (anon key + auth cookies).
 * For Server Components, Server Actions and Route Handlers.
 *
 * Use it for anything a customer reads or writes about themselves (profile,
 * addresses, orders, wishlist, reviews). Row Level Security in Postgres
 * guarantees they only ever see their own rows.
 *
 * For admin pages, still use this client: admin RLS policies check
 * public.is_admin(), so an admin's own session is enough and a stolen
 * non-admin session gets nothing.
 */
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export async function createClient() {
  // cookies() is async in Next 15+.
  const cookieStore = await cookies();

  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components can't set cookies. That's fine: src/proxy.ts
          // refreshes the session cookie before the page renders.
        }
      },
    },
  });
}
