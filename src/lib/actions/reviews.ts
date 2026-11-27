"use server";

/**
 * Submit a product review (signed-in customers only).
 *  - One review per customer per product (unique constraint).
 *  - Always starts as "pending" until an admin approves it (DB trigger).
 *  - "Verified purchase" is decided by the database from real paid/delivered
 *    orders — never from anything the browser sends.
 */
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { fieldErrors, formValues, type FormState } from "@/lib/validation/auth";

const reviewSchema = z.object({
  productId: z.uuid(),
  rating: z.coerce.number().int().min(1, "Please choose a star rating.").max(5),
  title: z.string().trim().min(2, "Please add a short title.").max(120),
  body: z.string().trim().min(10, "Please write at least a sentence (10+ characters).").max(2000),
});

/** "Chidinma Okafor" → "Chidinma O." */
function displayName(fullName: string | null): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RESH customer";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export async function submitReview(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please sign in to write a review." };

  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId"),
    rating: formData.get("rating"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values: formValues(formData) };

  if (!(await rateLimit("review", user.id, 5, 3600))) {
    return { status: "error", message: "You've submitted several reviews recently. Please try again later." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({
    product_id: parsed.data.productId,
    author_name: displayName(user.fullName),
    rating: parsed.data.rating,
    title: parsed.data.title,
    body: parsed.data.body,
  });

  if (error) {
    if (error.code === "23505") return { status: "error", message: "You've already reviewed this fragrance — thank you!" };
    console.error("[reviews] insert failed", error.message);
    return { status: "error", message: "We couldn't submit your review. Please try again.", values: formValues(formData) };
  }
  return { status: "success", message: "Thank you! Your review will appear once it has been approved." };
}
