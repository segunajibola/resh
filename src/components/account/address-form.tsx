"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { saveAddress } from "@/app/(store)/account/actions";
import { NIGERIAN_STATES } from "@/config/nigeria";
import type { Address } from "@/lib/queries/account";
import type { FormState } from "@/lib/validation/auth";

export function AddressForm({ address, defaults }: { address?: Address; defaults?: { fullName?: string; phone?: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAddress, { status: "idle" });
  const e = state.fieldErrors ?? {};
  // After a failed submit, show what was typed (React resets forms after actions).
  const v = (key: string, saved: string | null | undefined) => state.values?.[key] ?? saved ?? "";

  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      {address && <input type="hidden" name="id" value={address.id} />}
      <FormMessage state={state} className="sm:col-span-2" />
      <FormField label="Label (optional)" name="label" placeholder="Home, Office…" defaultValue={v("label", address?.label)} error={e.label} className="sm:col-span-2" />
      <FormField label="Full name" name="fullName" autoComplete="name" required defaultValue={v("fullName", address?.fullName ?? defaults?.fullName)} error={e.fullName} />
      <FormField label="Phone" name="phone" type="tel" autoComplete="tel" required defaultValue={v("phone", address?.phone ?? defaults?.phone)} error={e.phone} />
      <FormField label="Street address" name="line1" autoComplete="address-line1" required defaultValue={v("line1", address?.line1)} error={e.line1} className="sm:col-span-2" />
      <FormField
        label="Apartment, estate, landmark (optional)"
        name="line2"
        autoComplete="address-line2"
        defaultValue={v("line2", address?.line2)}
        error={e.line2}
        className="sm:col-span-2"
      />
      <FormField label="City / town" name="city" autoComplete="address-level2" required defaultValue={v("city", address?.city)} error={e.city} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="f-state" className="text-xs font-medium tracking-wide">
          State
        </label>
        <select
          id="f-state"
          name="state"
          required
          defaultValue={v("state", address?.state)}
          aria-invalid={e.state ? true : undefined}
          aria-describedby={e.state ? "f-state-error" : undefined}
          className={inputClass}
        >
          <option value="" disabled>
            Choose a state
          </option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {e.state && (
          <p id="f-state-error" className="text-xs text-danger">
            {e.state}
          </p>
        )}
      </div>
      <FormField label="Postal code (optional)" name="postalCode" autoComplete="postal-code" defaultValue={v("postalCode", address?.postalCode)} error={e.postalCode} />
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <label htmlFor="f-instructions" className="text-xs font-medium tracking-wide">
          Delivery instructions (optional)
        </label>
        <textarea
          id="f-instructions"
          name="deliveryInstructions"
          rows={3}
          maxLength={500}
          defaultValue={v("deliveryInstructions", address?.deliveryInstructions)}
          className={`${inputClass} h-auto py-3`}
        />
      </div>
      <label className="flex items-center gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="isDefault" defaultChecked={state.values ? state.values.isDefault === "on" : address?.isDefault} className="size-4 accent-charcoal" />
        Use as my default delivery address
      </label>
      <div className="flex items-center gap-6 sm:col-span-2">
        <Button type="submit" variant="luxe" size="xl" disabled={pending}>
          {pending ? "Saving…" : "Save address"}
        </Button>
        <Link href="/account/addresses" className="text-xs underline underline-offset-4">
          Cancel
        </Link>
      </div>
    </form>
  );
}
