/**
 * Supabase client for Client Components ("use client"). Anon key only, so it
 * can do exactly what RLS allows for the current visitor. Prefer reading data
 * in Server Components; use this for auth UI and small interactive reads.
 */
import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export function createClient() {
  return createBrowserClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
}
