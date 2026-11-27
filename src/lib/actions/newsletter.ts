"use server";

/**
 * Newsletter sign-up Server Action.
 *
 * Writes to public.newsletter_subscribers (created in Phase 3). RLS allows
 * anonymous INSERT only — nobody can read the list except admins.
 * A hidden "website" field catches simple bots (honeypot).
 */
import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";
import { publicEnv } from "@/lib/env";

export type NewsletterState = { status: "idle" | "success" | "error"; message?: string };

const schema = z.object({
  email: z.email("Please enter a valid email address.").max(254).transform((e) => e.trim().toLowerCase()),
  website: z.string().max(0).optional(), // honeypot — must stay empty
});

export async function subscribeToNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) {
    // Bots filling the honeypot get a quiet "success" so they learn nothing.
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return { status: "success" };
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check your email address." };
  }

  if (!publicEnv.hasSupabase) {
    return { status: "error", message: "Sign-ups open soon. Please message us on WhatsApp for updates." };
  }

  const supabase = createPublicClient();
  const { error } = await supabase.from("newsletter_subscribers").insert({ email: parsed.data.email, source: "website" });

  // 23505 = unique violation → already subscribed; treat as success without revealing it.
  if (error && error.code !== "23505") {
    console.error("newsletter insert failed", error.message);
    return { status: "error", message: "Something went wrong. Please try again in a moment." };
  }
  return { status: "success", message: "Thank you — you're on the list." };
}
