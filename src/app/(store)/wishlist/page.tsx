import type { Metadata } from "next";
import { WishlistView } from "@/components/store/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  robots: { index: false },
};

export default function WishlistPage() {
  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="mb-12 max-w-2xl">
        <p className="eyebrow">Saved for later</p>
        <h1 className="mt-3 text-5xl leading-none sm:text-6xl">Your wishlist</h1>
      </header>
      <WishlistView />
    </div>
  );
}
