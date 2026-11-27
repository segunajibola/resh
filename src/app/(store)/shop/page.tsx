import type { Metadata } from "next";
import { ShopView } from "@/components/shop/shop-view";
import { parseShopParams } from "@/lib/validation/shop";

export const metadata: Metadata = {
  title: "Shop all fragrances",
  description: "Browse RESH perfume oils, body mists and body sprays for women, men and everyone. Delivered from Abuja across Nigeria.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const filters = parseShopParams(await searchParams);

  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="mb-10 max-w-2xl lg:mb-14">
        <p className="eyebrow">The collection</p>
        <h1 className="mt-3 text-5xl leading-none sm:text-6xl">
          {filters.q ? (
            <>
              Results for <em>&ldquo;{filters.q}&rdquo;</em>
            </>
          ) : (
            "Shop all fragrances"
          )}
        </h1>
      </header>
      <ShopView basePath="/shop" filters={filters} />
    </div>
  );
}
