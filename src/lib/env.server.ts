/**
 * SERVER-ONLY secrets. Importing this file from a Client Component fails the
 * build (thanks to "server-only"), so secrets can never leak into the browser.
 */
import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing server environment variable ${name}. See .env.example.`);
  }
  return value;
}

export const serverEnv = {
  /** Bypasses Row Level Security — only for trusted server code. */
  get supabaseServiceRoleKey() {
    return required("SUPABASE_SERVICE_ROLE_KEY");
  },
  /** Paystack secret key; also used to verify webhook signatures (HMAC SHA-512). */
  get paystackSecretKey() {
    return required("PAYSTACK_SECRET_KEY");
  },
  /** Flutterwave secret key for server-side API calls. */
  get flutterwaveSecretKey() {
    return required("FLUTTERWAVE_SECRET_KEY");
  },
  /** Secret hash configured in the Flutterwave dashboard; sent as the `verif-hash` header. */
  get flutterwaveWebhookHash() {
    return required("FLUTTERWAVE_WEBHOOK_HASH");
  },
  /** Shared secret Vercel Cron sends to scheduled jobs. */
  get cronSecret() {
    return required("CRON_SECRET");
  },
  /** Optional: exchange-rate API endpoint and key for display-only currency conversion. */
  get exchangeRateApiUrl() {
    return process.env.EXCHANGE_RATE_API_URL || "";
  },
  get exchangeRateApiKey() {
    return process.env.EXCHANGE_RATE_API_KEY || "";
  },
};
