"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { updateProfile } from "@/app/(store)/account/actions";
import type { FormState } from "@/lib/validation/auth";

export function ProfileForm({ email, fullName, phone }: { email: string; fullName: string; phone: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, { status: "idle" });
  return (
    <form action={action} className="mt-8 flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <FormField label="Email" name="email" value={email} disabled readOnly hint="Your sign-in email can't be changed here." />
      <FormField label="Full name" name="fullName" defaultValue={state.values?.fullName ?? fullName} autoComplete="name" required error={state.fieldErrors?.fullName} />
      <FormField
        label="Phone number"
        name="phone"
        type="tel"
        defaultValue={state.values?.phone ?? phone}
        autoComplete="tel"
        placeholder="+234 …"
        error={state.fieldErrors?.phone}
      />
      <div className="flex flex-wrap items-center gap-6">
        <Button type="submit" variant="luxe" size="xl" disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </Button>
        <Link href="/forgot-password" className="text-xs underline underline-offset-4">
          Change password
        </Link>
      </div>
    </form>
  );
}
