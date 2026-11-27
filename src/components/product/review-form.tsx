"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { submitReview } from "@/lib/actions/reviews";
import { createClient } from "@/lib/supabase/browser";
import type { FormState } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";

/**
 * "Write a review". The product page is statically generated, so the
 * signed-in check happens here in the browser; the Server Action re-checks
 * on the server before saving anything.
 */
export function ReviewForm({ productId, productName, slug }: { productId: string; productName: string; slug: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(submitReview, { status: "idle" });

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  if (signedIn === null) return null;

  if (!signedIn) {
    return (
      <p className="text-sm text-taupe-deep">
        <Link href={`/login?next=${encodeURIComponent(`/products/${slug}#reviews`)}`} className="text-charcoal underline underline-offset-4">
          Sign in
        </Link>{" "}
        to write a review.
      </p>
    );
  }

  if (state.status === "success") return <FormMessage state={state} />;

  if (!open) {
    return (
      <Button type="button" variant="luxe-outline" size="xl" onClick={() => setOpen(true)}>
        Write a review
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5 border border-sand p-6" noValidate>
      <p className="font-serif text-2xl">Review {productName}</p>
      <FormMessage state={state} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <fieldset>
        <legend className="mb-2 text-xs font-medium tracking-wide">Your rating</legend>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setRating(n)}
              className="p-0.5"
            >
              <Star className={cn("size-6", n <= rating ? "text-gold" : "text-sand")} fill="currentColor" strokeWidth={0} aria-hidden />
            </button>
          ))}
        </div>
        {state.fieldErrors?.rating && <p className="mt-1.5 text-xs text-danger">{state.fieldErrors.rating}</p>}
      </fieldset>
      <FormField label="Title" name="title" maxLength={120} required defaultValue={state.values?.title} error={state.fieldErrors?.title} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="f-body" className="text-xs font-medium tracking-wide">
          Your review
        </label>
        <textarea
          id="f-body"
          name="body"
          rows={5}
          maxLength={2000}
          required
          defaultValue={state.values?.body}
          aria-invalid={state.fieldErrors?.body ? true : undefined}
          className={`${inputClass} h-auto py-3`}
        />
        {state.fieldErrors?.body && <p className="text-xs text-danger">{state.fieldErrors.body}</p>}
      </div>
      <p className="text-xs text-taupe-deep">Reviews are checked before they appear. Your first name and last initial are shown.</p>
      <div className="flex items-center gap-6">
        <Button type="submit" variant="luxe" size="xl" disabled={pending}>
          {pending ? "Submitting…" : "Submit review"}
        </Button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs underline underline-offset-4">
          Cancel
        </button>
      </div>
    </form>
  );
}
