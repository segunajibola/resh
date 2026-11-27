import { Hero } from "@/components/home/hero";
import { BrandStory } from "@/components/home/brand-story";
import { Testimonials } from "@/components/home/testimonials";
import { Newsletter } from "@/components/home/newsletter";
import { CollectionTile } from "@/components/store/collection-tile";
import { ProductGrid } from "@/components/store/product-grid";
import { SectionHeading } from "@/components/store/section-heading";
import {
  getBestSellers,
  getFeaturedCollections,
  getNewArrivals,
  getTestimonials,
} from "@/lib/queries/catalog";

// Rebuild the page at most every 5 minutes (ISR); admin edits will also
// trigger an immediate refresh from Phase 6.
export const revalidate = 300;

const genderTiles = [
  { slug: "women", title: "For Her", subtitle: "Florals, musks and soft gourmands", image: "/demo/campaign/gender-women.svg" },
  { slug: "men", title: "For Him", subtitle: "Woods, vetiver, leather and oud", image: "/demo/campaign/gender-men.svg" },
  { slug: "unisex", title: "For Everyone", subtitle: "Ambers, ouds and fresh compositions", image: "/demo/campaign/gender-unisex.svg" },
];

export default async function HomePage() {
  const [collections, bestSellers, newArrivals, testimonials] = await Promise.all([
    getFeaturedCollections(),
    getBestSellers(4),
    getNewArrivals(4),
    getTestimonials(),
  ]);

  return (
    <>
      <Hero />

      <section aria-labelledby="collections-heading" className="container-luxe py-20 lg:py-28">
        <SectionHeading
          id="collections-heading"
          eyebrow="Featured collections"
          title="Composed for every moment"
          link={{ href: "/collections", label: "All collections" }}
        />
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
          {collections.map((c) => (
            <li key={c.id}>
              <CollectionTile href={`/collections/${c.slug}`} title={c.name} image={c.image} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bestsellers-heading" className="border-t border-sand">
        <div className="container-luxe py-20 lg:py-28">
          <SectionHeading
            id="bestsellers-heading"
            eyebrow="Best sellers"
            title="The ones they come back for"
            link={{ href: "/collections/best-sellers", label: "Shop best sellers" }}
          />
          <ProductGrid products={bestSellers} className="mt-12" />
        </div>
      </section>

      <section aria-labelledby="new-heading" className="bg-cream">
        <div className="container-luxe py-20 lg:py-28">
          <SectionHeading
            id="new-heading"
            eyebrow="New arrivals"
            title="Just arrived"
            link={{ href: "/shop?sort=newest", label: "Shop new arrivals" }}
          />
          <ProductGrid products={newArrivals} className="mt-12" />
        </div>
      </section>

      <section aria-labelledby="gender-heading" className="container-luxe py-20 lg:py-28">
        <SectionHeading
          id="gender-heading"
          eyebrow="Shop by fragrance"
          title="Find what feels like you"
          description="Our fragrances are made to be worn by anyone — but if you know what you love, start here."
        />
        <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-3 lg:gap-x-8">
          {genderTiles.map((g) => (
            <li key={g.slug}>
              <CollectionTile
                href={`/shop?gender=${g.slug}`}
                title={g.title}
                subtitle={g.subtitle}
                image={{ url: g.image, alt: `${g.title} — RESH fragrances` }}
                sizes="(min-width: 640px) 33vw, 100vw"
              />
            </li>
          ))}
        </ul>
      </section>

      <BrandStory />
      <Testimonials items={testimonials} />
      <Newsletter />
    </>
  );
}
