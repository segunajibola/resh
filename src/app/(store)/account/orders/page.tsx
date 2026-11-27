import Link from "next/link";
import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMyOrders } from "@/lib/queries/account";
import { formatMoney, type CurrencyCode } from "@/lib/money";
import { PAYMENT_STATUS_LABEL } from "@/components/orders/order-detail";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });
const label = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default async function OrdersPage() {
  const orders = await getMyOrders();

  return (
    <section aria-labelledby="orders-heading">
      <h2 id="orders-heading" className="text-3xl">
        Orders
      </h2>
      {orders.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-3 border border-dashed border-sand py-16 text-center">
          <Package className="size-8 text-taupe" strokeWidth={1} aria-hidden />
          <p className="font-serif text-2xl">No orders yet</p>
          <p className="text-sm text-taupe-deep">When you place an order, you&apos;ll be able to track it here.</p>
          <Button asChild variant="luxe" size="xl" className="mt-3">
            <Link href="/shop">Start shopping</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-sand text-[0.6875rem] uppercase tracking-eyebrow text-taupe-deep">
              <tr>
                <th className="py-3 font-normal">Order</th>
                <th className="py-3 font-normal">Date</th>
                <th className="py-3 font-normal">Items</th>
                <th className="py-3 font-normal">Status</th>
                <th className="py-3 font-normal">Payment</th>
                <th className="py-3 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-4 font-medium">
                    <Link href={`/account/orders/${o.id}`} className="underline underline-offset-4 hover:text-taupe-deep">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="py-4 text-taupe-deep">{dateFmt.format(new Date(o.placedAt))}</td>
                  <td className="py-4">{o.itemCount}</td>
                  <td className="py-4">{label(o.status)}</td>
                  <td className="py-4">{PAYMENT_STATUS_LABEL[o.paymentStatus] ?? label(o.paymentStatus)}</td>
                  <td className="py-4 text-right tabular-nums">{formatMoney(o.totalMinor, o.currency as CurrencyCode)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
