"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { trackOrder } from "@/lib/actions/checkout";
import type { FormState } from "@/lib/validation/auth";

export function TrackForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(trackOrder, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <FormField
        label="Order number"
        name="orderNumber"
        placeholder="RSH-100123"
        autoComplete="off"
        required
        defaultValue={state.values?.orderNumber}
        error={state.fieldErrors?.orderNumber}
      />
      <FormField label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.fieldErrors?.email} />
      <Button type="submit" variant="luxe" size="xl" disabled={pending}>
        {pending ? "Looking up…" : "Find my order"}
      </Button>
      <p className="text-center text-sm text-taupe-deep">
        Have an account?{" "}
        <Link href="/account/orders" className="text-charcoal underline underline-offset-4">
          See all your orders
        </Link>
      </p>
    </form>
  );
}
