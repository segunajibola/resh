"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { subscribeToNewsletter, type NewsletterState } from "@/lib/actions/newsletter";

export function NewsletterForm() {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribeToNewsletter, { status: "idle" });

  if (state.status === "success") {
    return <p className="font-serif text-2xl lg:text-right">{state.message ?? "Thank you — you're on the list."}</p>;
  }

  return (
    <form action={action} className="w-full lg:max-w-lg lg:justify-self-end" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "newsletter-error" : undefined}
          className="h-12 flex-1 border-b border-charcoal/40 bg-transparent px-1 text-sm outline-none transition-colors placeholder:text-taupe-deep/70 focus:border-charcoal"
        />
        {/* Honeypot: hidden from people, tempting for bots */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <Button type="submit" variant="luxe" size="xl" disabled={pending}>
          {pending ? "Subscribing…" : "Subscribe"}
        </Button>
      </div>
      {state.status === "error" && (
        <p id="newsletter-error" role="alert" className="mt-3 text-xs text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}
