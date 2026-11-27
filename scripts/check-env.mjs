/**
 * Runs before every `npm run build` (the "prebuild" script).
 * Prints which required environment variables are present — NAMES ONLY,
 * never values — and stops the build early with a clear message if any
 * are missing. Locally, `next build` reads .env.local itself; this check
 * only looks at real environment variables when running on Vercel/CI.
 */
import { existsSync } from "node:fs";

const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
const recommended = ["NEXT_PUBLIC_SITE_URL"];

const onCI = Boolean(process.env.VERCEL || process.env.CI);
if (!onCI && existsSync(".env.local")) {
  console.log("[check-env] Local build — variables come from .env.local.");
  process.exit(0);
}

const where = process.env.VERCEL ? `Vercel (${process.env.VERCEL_ENV ?? "unknown"} environment)` : "CI";
console.log(`[check-env] Checking environment variables on ${where}:`);

let missing = 0;
for (const name of required) {
  const value = process.env[name];
  const ok = typeof value === "string" && value.trim() !== "";
  if (!ok) missing++;
  const warn = ok && value !== value.trim() ? " (has leading/trailing spaces!)" : "";
  console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : " — MISSING"}${warn}`);
}
for (const name of recommended) {
  console.log(`  ${process.env[name] ? "✓" : "!"} ${name}${process.env[name] ? "" : " — not set (SEO/payment URLs will use localhost)"}`);
}

if (missing > 0) {
  console.error(
    `\n[check-env] ${missing} required variable(s) missing. In Vercel: Project → Settings → Environment Variables → add them for the "${process.env.VERCEL_ENV ?? "Production"}" environment, then Redeploy.`,
  );
  process.exit(1);
}
