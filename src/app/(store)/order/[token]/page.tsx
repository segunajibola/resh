import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { OrderDetail } from "@/components/orders/order-detail";
import { getOrderByToken } from "@/lib/queries/orders";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });

/**
 * Private order page, reached from checkout or the order-tracking form.
 * The URL contains an unguessable token — anyone with the link can view the
 * order, so it shows only what the customer already knows.
 */
export default async function OrderPage({ params, searchParams }: PageProps<"/order/[token]">) {
  const [{ token }, { placed }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(token).success) notFound();
  const order = await getOrderByToken(token);
  if (!order) notFound();

  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="mb-12 max-w-2xl">
        <p className="eyebrow">Order {order.orderNumber}</p>
        <h1 className="mt-3 text-5xl leading-none sm:text-6xl">{placed ? "Thank you for your order" : "Your order"}</h1>
        <p className="mt-4 text-sm text-taupe-deep">
          {placed
            ? `We've received your order and will be in touch on ${order.phone} to confirm delivery. Keep this page's link to check progress.`
            : `Placed on ${dateFmt.format(new Date(order.placedAt))}.`}
        </p>
      </header>
      <OrderDetail order={order} />
    </div>
  );
}
