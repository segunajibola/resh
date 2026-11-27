import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="mb-10">
        <p className="eyebrow">Shopping bag</p>
        <h1 className="mt-3 text-5xl leading-none sm:text-6xl">Your bag</h1>
      </header>
      <CartView />
    </div>
  );
}
