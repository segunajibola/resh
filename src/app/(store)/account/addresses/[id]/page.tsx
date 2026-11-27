import { notFound } from "next/navigation";
import { z } from "zod";
import { AddressForm } from "@/components/account/address-form";
import { getMyAddress } from "@/lib/queries/account";

export default async function EditAddressPage({ params }: PageProps<"/account/addresses/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const address = await getMyAddress(id); // RLS: only the owner's rows are visible
  if (!address) notFound();
  return (
    <section aria-labelledby="edit-address-heading" className="max-w-2xl">
      <h2 id="edit-address-heading" className="mb-8 text-3xl">
        Edit address
      </h2>
      <AddressForm address={address} />
    </section>
  );
}
