import Link from "next/link";
import { MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/forms/form-message";
import { getMyAddresses } from "@/lib/queries/account";
import { deleteAddress, setDefaultAddress } from "../actions";

export default async function AddressesPage({ searchParams }: PageProps<"/account/addresses">) {
  const [addresses, { saved }] = await Promise.all([getMyAddresses(), searchParams]);

  return (
    <section aria-labelledby="addresses-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="addresses-heading" className="text-3xl">
            Addresses
          </h2>
          <p className="mt-2 text-sm text-taupe-deep">Saved addresses can be selected at checkout.</p>
        </div>
        <Button asChild variant="luxe-outline" size="xl">
          <Link href="/account/addresses/new">
            <Plus className="size-4" strokeWidth={1.5} aria-hidden />
            Add address
          </Link>
        </Button>
      </div>

      {saved && <FormMessage className="mt-6" state={{ status: "success", message: "Address saved." }} />}

      {addresses.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-3 border border-dashed border-sand py-16 text-center">
          <MapPin className="size-8 text-taupe" strokeWidth={1} aria-hidden />
          <p className="font-serif text-2xl">No saved addresses yet</p>
          <p className="text-sm text-taupe-deep">Add one now to make checkout quicker.</p>
        </div>
      ) : (
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col border border-sand p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.6875rem] uppercase tracking-eyebrow">{a.label || "Address"}</p>
                {a.isDefault && <span className="bg-cream px-2 py-0.5 text-[0.625rem] uppercase tracking-eyebrow">Default</span>}
              </div>
              <address className="mt-4 text-sm leading-relaxed not-italic">
                {a.fullName}
                <br />
                {a.line1}
                {a.line2 && (
                  <>
                    <br />
                    {a.line2}
                  </>
                )}
                <br />
                {a.city}, {a.state}
                <br />
                {a.phone}
              </address>
              <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-sand pt-4 text-xs">
                <Link href={`/account/addresses/${a.id}`} className="underline underline-offset-4">
                  Edit
                </Link>
                {!a.isDefault && (
                  <form action={setDefaultAddress}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="underline underline-offset-4">
                      Make default
                    </button>
                  </form>
                )}
                <form action={deleteAddress} className="ml-auto">
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" className="text-danger underline underline-offset-4">
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
