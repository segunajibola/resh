"use server";

/**
 * Account Server Actions. Each one re-checks the session (requireUser) and
 * writes through the user-scoped Supabase client, so Row Level Security
 * guarantees customers can only change their own rows.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addressSchema, profileSchema } from "@/lib/validation/account";
import { fieldErrors, formValues, type FormState } from "@/lib/validation/auth";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName"), phone: formData.get("phone") ?? "" });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);
  if (error) {
    console.error("[account] profile update failed", error.message);
    return { status: "error", message: "We couldn't save your details. Please try again.", values: formValues(formData) };
  }
  revalidatePath("/account");
  return { status: "success", message: "Your details have been saved.", values: formValues(formData) };
}

const MAX_ADDRESSES = 10;

export async function saveAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/account/addresses");
  const id = z.uuid().optional().safeParse(formData.get("id") || undefined);
  if (!id.success) return { status: "error", message: "Invalid address." };

  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };
  const a = parsed.data;

  const supabase = await createClient();
  const { count } = await supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  const isFirst = (count ?? 0) === 0;
  if (!id.data && (count ?? 0) >= MAX_ADDRESSES) {
    return { status: "error", message: `You can save up to ${MAX_ADDRESSES} addresses.` };
  }

  const makeDefault = a.isDefault || isFirst;
  if (makeDefault) {
    // Only one default allowed (enforced by a unique index) — clear the old one first.
    await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
  }

  const row = {
    label: a.label ?? null,
    full_name: a.fullName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2 ?? null,
    city: a.city,
    state: a.state,
    country: "NG",
    postal_code: a.postalCode ?? null,
    delivery_instructions: a.deliveryInstructions ?? null,
    is_default: makeDefault,
  };

  const { error } = id.data
    ? await supabase.from("addresses").update(row).eq("id", id.data).eq("user_id", user.id)
    : await supabase.from("addresses").insert({ ...row, user_id: user.id });

  if (error) {
    console.error("[account] save address failed", error.message);
    return { status: "error", message: "We couldn't save this address. Please try again.", values: formValues(formData) };
  }
  revalidatePath("/account/addresses");
  redirect("/account/addresses?saved=1");
}

export async function deleteAddress(formData: FormData) {
  const user = await requireUser("/account/addresses");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("addresses").delete().eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/account/addresses");
}

export async function setDefaultAddress(formData: FormData) {
  const user = await requireUser("/account/addresses");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
  await supabase.from("addresses").update({ is_default: true }).eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/account/addresses");
}
