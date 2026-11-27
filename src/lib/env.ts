/**
 * Public environment variables (safe to send to the browser).
 *
 * Only NEXT_PUBLIC_* values belong here. They must be read with the full
 * literal name (process.env.NEXT_PUBLIC_X) so Next.js can inline them into
 * client bundles. Secrets live in ./env.server.ts.
 *
 * Values are read lazily so a missing variable gives a clear error at the
 * point of use instead of crashing pages that don't need Supabase yet.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Locally: add it to .env.local. On Vercel: Settings → Environment Variables, then redeploy.`,
    );
  }
  return value;
}

export const publicEnv = {
  get supabaseUrl() {
    return required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
  },
  get supabaseAnonKey() {
    return required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  },
  /** Canonical site URL — used for SEO, Open Graph and payment callback URLs. */
  get siteUrl() {
    return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  },
  /** True once Supabase is configured; lets the storefront fall back to demo data. */
  get hasSupabase() {
    return Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    );
  },
};
