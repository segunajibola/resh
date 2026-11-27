import { requireUser } from "@/lib/auth";
import { AddressForm } from "@/components/account/address-form";

export default async function NewAddressPage() {
  const user = await requireUser("/account/addresses/new");
  return (
    <section aria-labelledby="new-address-heading" className="max-w-2xl">
      <h2 id="new-address-heading" className="mb-8 text-3xl">
        New address
      </h2>
      <AddressForm defaults={{ fullName: user.fullName ?? undefined, phone: user.phone ?? undefined }} />
    </section>
  );
}
