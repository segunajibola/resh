import type { Metadata } from "next";
import { CollectionTile } from "@/components/store/collection-tile";
import { getCollections } from "@/lib/queries/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Collections",
  description: "Explore RESH collections — perfume oils, body mists, body sprays, best sellers and curated edits.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="max-w-2xl">
        <p className="eyebrow">Collections</p>
        <h1 className="mt-3 text-5xl leading-none sm:text-7xl">Explore fragrances</h1>
        <p className="mt-5 text-sm leading-relaxed text-taupe-deep sm:text-base">
          From concentrated oils that stay close to the skin to airy mists made for layering — start with a texture, or
          with the scents our customers love most.
        </p>
      </header>
      <ul className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
        {collections.map((c) => (
          <li key={c.id}>
            <CollectionTile
              href={`/collections/${c.slug}`}
              title={c.name}
              subtitle={c.description}
              image={c.image}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
