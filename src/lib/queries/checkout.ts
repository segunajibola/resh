import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { PaymentSettings } from "@/lib/payments/methods";

/** Payment switches from store settings (public, non-secret). */
export async function getPaymentSettings(): Promise<PaymentSettings & { internationalShipping: boolean }> {
  const { data, error } = await createPublicClient()
    .from("store_settings")
    .select("paystack_enabled, flutterwave_enabled, bank_transfer_enabled, pay_on_delivery_enabled, international_shipping_enabled")
    .maybeSingle();
  if (error) throw new Error(`[checkout] settings: ${error.message}`);
  return {
    paystackEnabled: Boolean(data?.paystack_enabled),
    flutterwaveEnabled: Boolean(data?.flutterwave_enabled),
    bankTransferEnabled: Boolean(data?.bank_transfer_enabled),
    payOnDeliveryEnabled: Boolean(data?.pay_on_delivery_enabled),
    internationalShipping: Boolean(data?.international_shipping_enabled),
  };
}
