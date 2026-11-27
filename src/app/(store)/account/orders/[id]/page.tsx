import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChevronLeft } from "lucide-react";
import { OrderDetail } from "@/components/orders/order-detail";
import { getOrderForCustomer } from "@/lib/queries/orders";

export default async function AccountOrderPage({ params }: PageProps<"/account/orders/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const order = await getOrderForCustomer(id); // RLS: only the customer's own orders
  if (!order) notFound();

  return (
    <section aria-labelledby="order-heading">
      <Link href="/account/orders" className="inline-flex items-center gap-1 text-xs text-taupe-deep hover:text-charcoal">
        <ChevronLeft className="size-3.5" aria-hidden />
        All orders
      </Link>
      <h2 id="order-heading" className="mt-4 mb-10 text-3xl">
        Order {order.orderNumber}
      </h2>
      <OrderDetail order={order} />
    </section>
  );
}
