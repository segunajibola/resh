/**
 * Money helpers.
 *
 * All amounts are stored and calculated as INTEGER MINOR UNITS (kobo for NGN,
 * cents for USD) to avoid floating-point errors: ₦25,000 is stored as 2500000.
 * Paystack and Flutterwave both work comfortably with this (Paystack expects
 * minor units directly).
 */

export type CurrencyCode = "NGN" | "USD" | "GBP" | "EUR" | "GHS" | "KES" | "ZAR";

/** Minor units per major unit. All currencies we plan to support use 100. */
const MINOR_UNITS: Record<CurrencyCode, number> = {
  NGN: 100,
  USD: 100,
  GBP: 100,
  EUR: 100,
  GHS: 100,
  KES: 100,
  ZAR: 100,
};

export function toMinor(major: number, currency: CurrencyCode = "NGN"): number {
  return Math.round(major * MINOR_UNITS[currency]);
}

export function toMajor(minor: number, currency: CurrencyCode = "NGN"): number {
  return minor / MINOR_UNITS[currency];
}

/**
 * Format minor units for display, e.g. formatMoney(2500000) → "₦25,000".
 * Whole amounts drop the decimals; fractional amounts show two.
 */
export function formatMoney(minor: number, currency: CurrencyCode = "NGN"): string {
  const major = toMajor(minor, currency);
  const whole = Number.isInteger(major);
  return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);
}
