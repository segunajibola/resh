"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { checkoutActions } from "@/lib/client/checkout";
import { DISCOUNT_ERROR_MESSAGES, type Quote } from "@/lib/checkout/types";
import { inputClass } from "@/components/forms/form-field";

/** Apply / remove a discount code. The code is validated by the server quote. */
export function DiscountField({ code, quote }: { code: string; quote: Quote | null }) {
  const [draft, setDraft] = useState("");
  const applied = quote?.discount.code && quote.discount.amount > 0 ? quote.discount : null;
  const error = code && quote?.discount.error ? DISCOUNT_ERROR_MESSAGES[quote.discount.error] : null;

  if (code && applied) {
    return (
      <div className="flex items-center justify-between gap-3 bg-cream px-4 py-3 text-sm">
        <div>
          <span className="font-medium">{applied.code}</span>
          {applied.description && <span className="block text-xs text-taupe-deep">{applied.description}</span>}
        </div>
        <button type="button" onClick={() => checkoutActions.setDiscountCode("")} aria-label="Remove discount code" className="p-1 hover:opacity-60">
          <X className="size-4" strokeWidth={1.5} aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) checkoutActions.setDiscountCode(draft);
        }}
      >
        <label htmlFor="discount-code" className="sr-only">
          Discount code
        </label>
        <input
          id="discount-code"
          value={draft}
          onChange={(e) => setDraft(e.target.value.toUpperCase())}
          placeholder="Discount code"
          maxLength={32}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "discount-error" : undefined}
          className={`${inputClass} h-11 uppercase placeholder:normal-case`}
        />
        <button type="submit" className="h-11 shrink-0 border border-charcoal px-4 text-[0.6875rem] uppercase tracking-eyebrow hover:bg-charcoal hover:text-ivory">
          Apply
        </button>
      </form>
      {error && (
        <p id="discount-error" role="alert" className="mt-2 text-xs text-danger">
          {error}{" "}
          <button type="button" className="underline" onClick={() => checkoutActions.setDiscountCode("")}>
            Clear
          </button>
        </p>
      )}
    </div>
  );
}
