import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Truck, MessageCircle, Droplets } from "lucide-react";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { FragranceNotes } from "@/components/product/fragrance-notes";
import { ProductReviews } from "@/components/product/product-reviews";
import { ReviewForm } from "@/components/product/review-form";
import { ProductGrid } from "@/components/store/product-grid";
import { RatingStars } from "@/components/store/rating-stars";
import { SectionHeading } from "@/components/store/section-heading";
import { getAllProductSlugs, getProductBySlug, getProductReviews, getRelatedProducts } from "@/lib/queries/catalog";
import { defaultVariant, isInStock, minPrice, maxPrice } from "@/lib/catalog/filter";
import { toCartLine, toWishlistItem } from "@/lib/catalog/snapshots";
import { publicEnv } from "@/lib/env";
import { siteConfig } from "@/config/site";
import { GENDERS } from "@/lib/validation/shop";

export const revalidate = 300;

/** Pre-render every product page at build time; new products render on first visit. */
export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  const title = `${product.name} — ${product.category.singular}`;
  const description = `${product.tagline} ${product.brand.name} ${product.category.singular.toLowerCase()}, from ${(minPrice(product) / 100).toLocaleString("en-NG")} naira.`;
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${title} · ${siteConfig.name}`,
      description,
      type: "website",
      url: `/products/${product.slug}`,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [reviews, related] = await Promise.all([getProductReviews(product.id), getRelatedProducts(product)]);
  const productUrl = `${publicEnv.siteUrl}/products/${product.slug}`;
  const genderLabel = GENDERS.find((g) => g.value === product.gender)?.label ?? product.gender;

  // Structured data so search engines can show price, availability and rating.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku,
    brand: { "@type": "Brand", name: product.brand.name },
    category: product.category.name,
    image: product.images.map((i) => (i.url.startsWith("http") ? i.url : `${publicEnv.siteUrl}${i.url}`)),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "NGN",
      lowPrice: (minPrice(product) / 100).toFixed(2),
      highPrice: (maxPrice(product) / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: isInStock(product) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: productUrl,
    },
    ...(product.ratingCount > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: product.ratingAverage, reviewCount: product.ratingCount },
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so product text can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="container-luxe pt-6 pb-20 lg:pt-10">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-taupe-deep lg:mb-10">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/shop" className="hover:text-charcoal">
                Shop
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight className="size-3" aria-hidden />
              <Link href={`/collections/${product.category.slug}`} className="hover:text-charcoal">
                {product.category.name}
              </Link>
            </li>
            <li aria-current="page" className="flex items-center gap-1.5 text-charcoal">
              <ChevronRight className="size-3" aria-hidden />
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 xl:gap-24">
          <div className="-mx-5 min-w-0 sm:mx-0">
            <ProductGallery images={product.images} name={product.name} />
          </div>

          <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow">{product.brand.name}</p>
            <h1 className="mt-3 text-5xl leading-none sm:text-6xl">{product.name}</h1>
            <p className="mt-4 font-serif text-xl text-taupe-deep italic">{product.tagline}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-taupe-deep">
              {product.ratingCount > 0 && (
                <a href="#reviews" className="hover:text-charcoal">
                  <RatingStars rating={product.ratingAverage} count={product.ratingCount} />
                </a>
              )}
              <span>{product.category.singular}</span>
              <span aria-hidden>·</span>
              <Link href={`/shop?gender=${product.gender}`} className="hover:text-charcoal">
                {product.gender === "unisex" ? "Unisex" : `For ${genderLabel.toLowerCase()}`}
              </Link>
            </div>

            <div className="mt-8 border-t border-sand pt-8">
              <ProductPurchase
                variants={product.variants.map((v) => ({ ...toCartLine(product, v), compareAtMinor: v.compareAtMinor ?? null }))}
                defaultVariantId={defaultVariant(product).id}
                wishlistItem={toWishlistItem(product)}
                productUrl={productUrl}
              />
            </div>

            <div className="mt-10 space-y-4 border-t border-sand pt-8">
              <h2 className="sr-only">Description</h2>
              <p className="text-sm leading-relaxed text-charcoal/85">{product.description}</p>
            </div>

            <ul className="mt-8 flex flex-col gap-3 border-t border-sand pt-8 text-xs text-taupe-deep">
              <li className="flex items-center gap-3">
                <Truck className="size-4 text-charcoal" strokeWidth={1.5} aria-hidden />
                Delivered from Abuja across Nigeria —{" "}
                <Link href="/policies/delivery" className="underline underline-offset-4 hover:text-charcoal">
                  delivery information
                </Link>
              </li>
              <li className="flex items-center gap-3">
                <Droplets className="size-4 text-charcoal" strokeWidth={1.5} aria-hidden />
                {product.category.slug === "perfume-oils"
                  ? "Apply to pulse points — wrists, neck and behind the ears."
                  : "Spray from 15–20cm onto skin, hair or clothing."}
              </li>
              <li className="flex items-center gap-3">
                <MessageCircle className="size-4 text-charcoal" strokeWidth={1.5} aria-hidden />
                Not sure? Our team will help you choose on WhatsApp.
              </li>
            </ul>
          </div>
        </div>

        {product.notes && (
          <section aria-labelledby="notes-heading" className="mt-24 lg:mt-32">
            <SectionHeading id="notes-heading" eyebrow="The composition" title="Fragrance notes" />
            <div className="mt-10">
              <FragranceNotes notes={product.notes} />
            </div>
          </section>
        )}

        <div id="reviews" className="mt-24 scroll-mt-28 lg:mt-32">
          <ProductReviews
            reviews={reviews}
            average={product.ratingAverage}
            form={<ReviewForm productId={product.id} productName={product.name} slug={product.slug} />}
          />
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-24 lg:mt-32">
            <SectionHeading
              id="related-heading"
              eyebrow="You may also like"
              title="Related fragrances"
              link={{ href: `/collections/${product.category.slug}`, label: `All ${product.category.name.toLowerCase()}` }}
            />
            <ProductGrid products={related} className="mt-12" />
          </section>
        )}
      </div>
    </>
  );
}
