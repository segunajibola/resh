import { formatMoney } from "@/lib/money";
import type { Quote } from "@/lib/checkout/types";

/** Subtotal / discount / delivery / total rows, shared by cart and checkout. */
export function OrderTotals({ quote, deliveryHint }: { quote: Quote; deliveryHint?: string }) {
  const d = quote.delivery;
  return (
    <dl className="flex flex-col gap-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-taupe-deep">Subtotal</dt>
        <dd className="tabular-nums">{formatMoney(quote.subtotal)}</dd>
      </div>
      {quote.discount.amount > 0 && (
        <div className="flex justify-between text-gold-deep">
          <dt>Discount ({quote.discount.code})</dt>
          <dd className="tabular-nums">−{formatMoney(quote.discount.amount)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-4">
        <dt className="text-taupe-deep">
          Delivery{d.zoneName ? <span className="block text-xs">{d.zoneName}</span> : null}
        </dt>
        <dd className="text-right tabular-nums">
          {d.fee == null ? <span className="text-xs text-taupe-deep">{deliveryHint ?? "Calculated at checkout"}</span> : d.fee === 0 ? "Free" : formatMoney(d.fee)}
        </dd>
      </div>
      {d.fee != null && d.fee > 0 && d.freeDeliveryThreshold != null && (
        <p className="text-xs text-taupe-deep">
          Free delivery to this area on orders over {formatMoney(d.freeDeliveryThreshold)}.
        </p>
      )}
      {d.daysMin != null && d.daysMax != null && (
        <p className="text-xs text-taupe-deep">
          Estimated delivery: {d.daysMin === d.daysMax ? d.daysMin : `${d.daysMin}–${d.daysMax}`} working days.
        </p>
      )}
      <div className="flex items-baseline justify-between border-t border-sand pt-4">
        <dt className="text-[0.6875rem] uppercase tracking-eyebrow">Total</dt>
        <dd className="font-serif text-3xl tabular-nums">{formatMoney(quote.total)}</dd>
      </div>
      <p className="text-xs text-taupe-deep">All prices in Nigerian Naira (NGN), including taxes.</p>
    </dl>
  );
}
