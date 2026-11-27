import Link from "next/link";
import { Check, MessageCircle, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";
import { formatMoney, type CurrencyCode } from "@/lib/money";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/payments/methods";
import type { OrderView } from "@/lib/queries/orders";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Preparing" },
  { key: "shipped", label: "On its way" },
  { key: "delivered", label: "Delivered" },
] as const;

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
  awaiting_verification: "Transfer being verified",
  pay_on_delivery: "Pay on delivery",
};

/** Full order view shared by the guest link (/order/[token]) and the account (/account/orders/[id]). */
export function OrderDetail({ order }: { order: OrderView }) {
  const money = (n: number) => formatMoney(n, order.currency as CurrencyCode);
  const cancelled = order.status === "cancelled";
  const stepIndex = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <div className="flex flex-col gap-12">
        {/* Progress */}
        <section aria-labelledby="progress-heading">
          <h2 id="progress-heading" className="sr-only">
            Order progress
          </h2>
          {cancelled ? (
            <p className="bg-danger-soft px-4 py-3 text-sm text-danger">This order was cancelled.</p>
          ) : (
            <ol className="grid grid-cols-5 gap-2">
              {STEPS.map((s, i) => {
                const done = i <= stepIndex;
                return (
                  <li key={s.key} className="flex flex-col gap-2" aria-current={i === stepIndex ? "step" : undefined}>
                    <span className={cn("h-0.5 w-full", done ? "bg-charcoal" : "bg-sand")} />
                    <span className={cn("flex items-center gap-1 text-[0.6875rem] leading-tight", done ? "text-charcoal" : "text-taupe-deep")}>
                      {done && <Check className="size-3 shrink-0" aria-hidden />}
                      {s.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          {(order.tracking.number || order.tracking.url) && (
            <p className="mt-6 flex flex-wrap items-center gap-2 text-sm">
              <Truck className="size-4" strokeWidth={1.5} aria-hidden />
              {order.tracking.carrier && <span>{order.tracking.carrier}</span>}
              {order.tracking.number && <span className="font-medium">#{order.tracking.number}</span>}
              {order.tracking.url && /^https:\/\//.test(order.tracking.url) && (
                <a href={order.tracking.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  Track delivery
                </a>
              )}
            </p>
          )}
        </section>

        {/* Items */}
        <section aria-labelledby="items-heading">
          <h2 id="items-heading" className="font-serif text-3xl">
            Items
          </h2>
          <ul className="mt-6 divide-y divide-sand border-y border-sand">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-4 py-5">
                <div className="relative aspect-4/5 w-16 shrink-0 overflow-hidden bg-cream">
                  {i.imageUrl && <SmartImage src={i.imageUrl} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="flex-1 text-sm">
                  <p className="text-[0.625rem] uppercase tracking-eyebrow text-taupe-deep">{i.brandName}</p>
                  {i.slug ? (
                    <Link href={`/products/${i.slug}`} className="font-serif text-lg hover:underline">
                      {i.productName}
                    </Link>
                  ) : (
                    <p className="font-serif text-lg">{i.productName}</p>
                  )}
                  <p className="text-xs text-taupe-deep">
                    {i.variantLabel} · {i.quantity} × {money(i.unitPrice)}
                  </p>
                </div>
                <p className="text-sm tabular-nums">{money(i.lineTotal)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* History */}
        {order.history.length > 0 && (
          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="font-serif text-3xl">
              Updates
            </h2>
            <ol className="mt-6 flex flex-col gap-4 border-l border-sand pl-6">
              {[...order.history].reverse().map((h, idx) => (
                <li key={idx} className="text-sm">
                  <p>{h.note ?? STEPS.find((s) => s.key === h.status)?.label ?? h.status}</p>
                  <time dateTime={h.createdAt} className="text-xs text-taupe-deep">
                    {dateFmt.format(new Date(h.createdAt))}
                  </time>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
        <div className="flex flex-col gap-4 bg-cream/60 p-6 text-sm">
          <h2 className="font-serif text-2xl">Summary</h2>
          <dl className="flex flex-col gap-2">
            <div className="flex justify-between">
              <dt className="text-taupe-deep">Subtotal</dt>
              <dd className="tabular-nums">{money(order.subtotal)}</dd>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-gold-deep">
                <dt>Discount{order.discountCode ? ` (${order.discountCode})` : ""}</dt>
                <dd className="tabular-nums">−{money(order.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-taupe-deep">Delivery</dt>
              <dd className="tabular-nums">{order.deliveryFee === 0 ? "Free" : money(order.deliveryFee)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-sand pt-3">
              <dt className="text-[0.6875rem] uppercase tracking-eyebrow">Total</dt>
              <dd className="font-serif text-2xl tabular-nums">{money(order.total)}</dd>
            </div>
          </dl>
          <div className="border-t border-sand pt-4">
            <p className="text-[0.6875rem] uppercase tracking-eyebrow">Payment</p>
            <p className="mt-2">{PAYMENT_METHODS[order.paymentMethod as PaymentMethod]?.label ?? order.paymentMethod}</p>
            <p className="text-taupe-deep">{PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus}</p>
            {order.paymentMethod === "pay_on_delivery" && order.paymentStatus === "pay_on_delivery" && (
              <p className="mt-2 text-xs text-taupe-deep">
                Please have {money(order.total)} ready when your order arrives. We&apos;ll call {order.phone} before delivery.
              </p>
            )}
          </div>
          <div className="border-t border-sand pt-4">
            <p className="text-[0.6875rem] uppercase tracking-eyebrow">Delivering to</p>
            <address className="mt-2 not-italic leading-relaxed">
              {order.fullName}
              <br />
              {order.address.line1}
              {order.address.line2 && (
                <>
                  <br />
                  {order.address.line2}
                </>
              )}
              <br />
              {order.address.city}, {order.address.state}
              <br />
              {order.phone}
            </address>
          </div>
        </div>
        <Button asChild variant="luxe-outline" size="xl">
          <a href={whatsappLink(`Hello RESH, I have a question about my order ${order.orderNumber}.`)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
            Ask about this order
          </a>
        </Button>
      </aside>
    </div>
  );
}
