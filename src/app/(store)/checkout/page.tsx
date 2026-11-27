import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getCurrentUser } from "@/lib/auth";
import { getMyAddresses } from "@/lib/queries/account";
import { getPaymentSettings } from "@/lib/queries/checkout";
import { availableMethods } from "@/lib/payments/methods";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/** Guests and signed-in customers can both check out. */
export default async function CheckoutPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getPaymentSettings()]);
  const addresses = user ? await getMyAddresses() : [];

  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="mb-10">
        <p className="eyebrow">Secure checkout</p>
        <h1 className="mt-3 text-5xl leading-none sm:text-6xl">Checkout</h1>
      </header>
      <CheckoutForm
        user={user ? { email: user.email, fullName: user.fullName ?? "", phone: user.phone ?? "" } : null}
        addresses={addresses}
        methods={availableMethods(settings)}
        internationalShipping={settings.internationalShipping}
      />
    </div>
  );
}
