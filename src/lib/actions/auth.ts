"use server";

/**
 * Authentication Server Actions. They run on the server, validate input with
 * zod, apply rate limits, and set the session cookie via the server client.
 * Error messages are deliberately generic so they don't reveal which emails
 * have accounts.
 */
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { safeNext } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import {
  fieldErrors,
  formValues,
  newPasswordSchema,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
  type FormState,
} from "@/lib/validation/auth";

const tooMany = (formData: FormData): FormState => ({
  status: "error",
  message: "Too many attempts. Please wait a few minutes and try again.",
  values: formValues(formData),
});

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("website")) return { status: "success", message: "Check your email to confirm your account." }; // honeypot
  const parsed = signUpSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  const ip = await clientIp();
  if (!(await rateLimit("signup", ip, 5, 3600))) return tooMany(formData);

  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${publicEnv.siteUrl}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("[auth] signUp failed:", error.message);
    if (/password/i.test(error.message)) return { status: "error", fieldErrors: { password: error.message }, values: formValues(formData) };
    return { status: "error", message: "We couldn't create your account. Please try again.", values: formValues(formData) };
  }

  // Email confirmation disabled → already signed in.
  if (data.session) redirect(next);
  return { status: "success", message: `We've sent a confirmation link to ${parsed.data.email}. Open it to activate your account.` };
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  const ip = await clientIp();
  const allowed =
    (await rateLimit("login-ip", ip, 20, 900)) && (await rateLimit("login-email", parsed.data.email, 8, 900));
  if (!allowed) return tooMany(formData);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (/not confirmed/i.test(error.message)) {
      return { status: "error", message: "Please confirm your email first — check your inbox for the link.", values: formValues(formData) };
    }
    return { status: "error", message: "Incorrect email or password.", values: formValues(formData) };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetRequestSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  const ip = await clientIp();
  if (!(await rateLimit("reset-ip", ip, 5, 3600)) || !(await rateLimit("reset-email", parsed.data.email, 3, 3600))) {
    return tooMany(formData);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.siteUrl}/auth/confirm?next=/reset-password`,
  });
  if (error) console.error("[auth] reset request failed:", error.message);

  // Same response whether or not the account exists.
  return { status: "success", message: "If an account exists for that email, we've sent a link to reset your password." };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", message: "Your reset link has expired. Please request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { status: "error", message: /different/i.test(error.message) ? "Choose a password you haven't used before." : "We couldn't update your password. Please try again." };
  }
  redirect("/account?password=updated");
}
