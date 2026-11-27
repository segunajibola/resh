"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";
import { inputClass } from "@/components/forms/form-field";
import { cartActions, MAX_LINE_QTY } from "@/lib/client/cart";
import { useCheckoutState } from "@/lib/client/checkout";
import { ISSUE_MESSAGES } from "@/lib/checkout/types";
import { NIGERIAN_STATES } from "@/config/nigeria";
import { formatMoney } from "@/lib/money";
import { whatsappLink, whatsappOrderMessage } from "@/lib/whatsapp";
import { DiscountField } from "./discount-field";
import { OrderTotals } from "./order-totals";
import { useCartQuote, useHydrated } from "./use-cart-quote";

export function CartView() {
  const hydrated = useHydrated();
  const { discountCode } = useCheckoutState();
  const [state, setState] = useState("");
  const { lines, quote, error, loading } = useCartQuote({ discountCode, state });

  if (!hydrated) return <div className="h-96 animate-pulse bg-cream/60" aria-busy aria-label="Loading your bag" />;

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 border-y border-sand py-24 text-center">
        <ShoppingBag className="size-10 text-taupe" strokeWidth={1} aria-hidden />
        <p className="font-serif text-3xl">Your bag is empty</p>
        <p className="max-w-sm text-sm text-taupe-deep">Discover perfume oils, mists and sprays chosen for character.</p>
        <Button asChild variant="luxe" size="xl" className="mt-2">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    );
  }

  const issueFor = (variantId: string) => quote?.issues.find((i) => i.variantId === variantId);
  const quoteLine = (variantId: string) => quote?.lines.find((l) => l.variantId === variantId);
  const blocking = (quote?.issues.length ?? 0) > 0;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-16">
      <ul className="divide-y divide-sand border-y border-sand" aria-label="Items in your bag">
        {lines.map((line) => {
          const q = quoteLine(line.variantId);
          const issue = issueFor(line.variantId);
          const stock = q?.stock ?? line.stock;
          const options = q?.options ?? [];
          return (
            <li key={line.variantId} className="flex gap-5 py-6">
              <Link href={`/products/${line.slug}`} className="relative aspect-4/5 w-24 shrink-0 overflow-hidden bg-cream sm:w-28">
                <SmartImage src={line.image} alt={line.name} fill sizes="112px" className="object-cover" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[0.625rem] uppercase tracking-eyebrow text-taupe-deep">{line.brand}</p>
                    <Link href={`/products/${line.slug}`} className="font-serif text-xl leading-tight hover:underline">
                      {line.name}
                    </Link>
                    <p className="mt-1 text-sm tabular-nums text-taupe-deep">{formatMoney(q?.unitPrice ?? line.priceMinor)} each</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => cartActions.remove(line.variantId)}
                    aria-label={`Remove ${line.name} ${line.size}`}
                    className="-mr-2 inline-flex size-9 items-center justify-center text-taupe-deep hover:text-charcoal"
                  >
                    <X className="size-4" strokeWidth={1.5} aria-hidden />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {options.length > 1 ? (
                    <label className="flex items-center gap-2 text-xs">
                      <span className="text-taupe-deep">Size</span>
                      <select
                        value={line.variantId}
                        onChange={(e) => {
                          const opt = options.find((o) => o.variantId === e.target.value);
                          if (!opt) return;
                          cartActions.changeVariant(line.variantId, {
                            ...line,
                            variantId: opt.variantId,
                            size: opt.label,
                            priceMinor: opt.price,
                            stock: opt.stock,
                          });
                        }}
                        className={`${inputClass} h-9 w-auto py-0 pr-8 text-xs`}
                      >
                        {options.map((o) => (
                          <option key={o.variantId} value={o.variantId} disabled={o.stock <= 0 && o.variantId !== line.variantId}>
                            {o.label} — {formatMoney(o.price)}
                            {o.stock <= 0 ? " (sold out)" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <span className="text-xs text-taupe-deep">Size: {line.size}</span>
                  )}

                  <div className="flex items-center border border-sand" role="group" aria-label={`Quantity of ${line.name}`}>
                    <button
                      type="button"
                      onClick={() => cartActions.setQuantity(line.variantId, line.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="inline-flex size-9 items-center justify-center hover:bg-cream"
                    >
                      <Minus className="size-3" aria-hidden />
                    </button>
                    <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => cartActions.setQuantity(line.variantId, line.quantity + 1)}
                      disabled={line.quantity >= Math.min(MAX_LINE_QTY, stock)}
                      aria-label="Increase quantity"
                      className="inline-flex size-9 items-center justify-center hover:bg-cream disabled:opacity-40"
                    >
                      <Plus className="size-3" aria-hidden />
                    </button>
                  </div>

                  <p className="ml-auto text-sm tabular-nums">{formatMoney(q?.lineTotal ?? line.priceMinor * line.quantity)}</p>
                </div>

                {issue && (
                  <p role="alert" className="flex items-center gap-2 text-xs text-danger">
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden />
                    {ISSUE_MESSAGES[issue.code](issue.available)}
                    {issue.code === "insufficient_stock" && (
                      <button type="button" className="underline" onClick={() => cartActions.setQuantity(line.variantId, issue.available)}>
                        Set to {issue.available}
                      </button>
                    )}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <aside aria-label="Order summary" className="lg:sticky lg:top-28 lg:self-start">
        <div className="flex flex-col gap-6 bg-cream/60 p-6 sm:p-8">
          <h2 className="font-serif text-3xl">Summary</h2>
          <DiscountField code={discountCode} quote={quote} />

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium tracking-wide">Estimate delivery</span>
            <select value={state} onChange={(e) => setState(e.target.value)} className={inputClass}>
              <option value="">Choose your state</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div aria-live="polite" aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {quote ? (
              <OrderTotals quote={quote} deliveryHint={quote.delivery.error === "no_zone" ? "Not available online — ask on WhatsApp" : undefined} />
            ) : (
              <p className="text-sm text-taupe-deep">{error ?? "Calculating…"}</p>
            )}
          </div>
          {error && quote && <p className="text-xs text-danger">{error}</p>}

          <div className="flex flex-col gap-2.5">
            {blocking ? (
              <Button type="button" variant="luxe" size="xl" disabled>
                Review items to continue
              </Button>
            ) : (
              <Button asChild variant="luxe" size="xl">
                <Link href="/checkout">Checkout</Link>
              </Button>
            )}
            <Button asChild variant="luxe-outline" size="xl">
              <a
                href={whatsappLink(whatsappOrderMessage(lines.map((l) => ({ productName: `${l.brand} ${l.name}`, size: l.size, quantity: l.quantity }))))}
                target="_blank"
                rel="noopener noreferrer"
              >
                Order on WhatsApp instead
              </a>
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
