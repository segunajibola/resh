/**
 * Payment methods the storefront can offer.
 *
 * A method is shown at checkout only when it is BOTH implemented in code and
 * enabled by the admin in store settings (and, for pay on delivery, allowed
 * in the customer's delivery zone). Paystack, Flutterwave and bank transfer
 * are implemented in Phase 5; until then they stay hidden even if enabled,
 * so customers never see an option that can't complete.
 */
export type PaymentMethod = "paystack" | "flutterwave" | "bank_transfer" | "pay_on_delivery";

export const PAYMENT_METHODS: Record<PaymentMethod, { label: string; description: string; implemented: boolean }> = {
  paystack: { label: "Card, bank or USSD (Paystack)", description: "Pay securely online.", implemented: false },
  flutterwave: { label: "Card, bank or USSD (Flutterwave)", description: "Pay securely online.", implemented: false },
  bank_transfer: {
    label: "Bank transfer",
    description: "Transfer to our account; we confirm your payment before dispatch.",
    implemented: false,
  },
  pay_on_delivery: {
    label: "Pay on delivery",
    description: "Pay the rider by transfer or cash when your order arrives.",
    implemented: true,
  },
};

export type PaymentSettings = {
  paystackEnabled: boolean;
  flutterwaveEnabled: boolean;
  bankTransferEnabled: boolean;
  payOnDeliveryEnabled: boolean;
};

/** Methods to show, before considering the delivery zone. */
export function availableMethods(s: PaymentSettings): PaymentMethod[] {
  const enabled: Record<PaymentMethod, boolean> = {
    paystack: s.paystackEnabled,
    flutterwave: s.flutterwaveEnabled,
    bank_transfer: s.bankTransferEnabled,
    pay_on_delivery: s.payOnDeliveryEnabled,
  };
  return (Object.keys(PAYMENT_METHODS) as PaymentMethod[]).filter((m) => PAYMENT_METHODS[m].implemented && enabled[m]);
}
