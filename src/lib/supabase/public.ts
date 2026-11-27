/**
 * Anon Supabase client WITHOUT cookies, for public catalogue reads on the
 * server (products, collections, approved reviews, store settings).
 *
 * Because it never reads cookies, pages that use it can be statically
 * rendered / revalidated (ISR), which keeps the storefront fast. RLS limits
 * it to published, public data.
 */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export function createPublicClient() {
  return createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
