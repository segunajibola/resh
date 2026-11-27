/**
 * Service-role Supabase client: BYPASSES Row Level Security.
 *
 * Server-only, and only for work no user session can do on its own:
 *   - payment webhooks / verification (no user session present)
 *   - order creation inside a validated Server Action (stock + price checks)
 *   - scheduled clean-up jobs
 *
 * Never return rows from this client to the browser without choosing the
 * columns explicitly.
 */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

export function createServiceClient() {
  return createClient<Database>(publicEnv.supabaseUrl, serverEnv.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
