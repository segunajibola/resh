import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShopView } from "@/components/shop/shop-view";
import { SmartImage } from "@/components/store/smart-image";
import { getCategories, getCollectionBySlug, getCollections } from "@/lib/queries/catalog";
import { parseShopParams } from "@/lib/validation/shop";

export async function generateStaticParams() {
  return (await getCollections()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return {};
  return {
    title: collection.name,
    description: collection.description,
    alternates: { canonical: `/collections/${collection.slug}` },
  };
}

export default async function CollectionPage({ params, searchParams }: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const [collection, categories] = await Promise.all([getCollectionBySlug(slug), getCategories()]);
  if (!collection) notFound();

  const filters = { ...parseShopParams(await searchParams), collection: collection.slug };
  const isCategory = categories.some((c) => c.slug === collection.slug);
  const basePath = `/collections/${collection.slug}`;

  return (
    <>
      <section className="border-b border-sand bg-cream">
        <div className="container-luxe grid items-center gap-8 py-10 sm:grid-cols-[1fr_12rem] lg:grid-cols-[1fr_16rem] lg:py-14">
          <div>
            <nav aria-label="Breadcrumb" className="text-xs text-taupe-deep">
              <Link href="/collections" className="hover:text-charcoal">
                Collections
              </Link>
            </nav>
            <h1 className="mt-4 text-5xl leading-none sm:text-7xl">{collection.name}</h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-taupe-deep sm:text-base">{collection.description}</p>
          </div>
          <div className="relative hidden aspect-4/5 overflow-hidden sm:block">
            <SmartImage src={collection.image.url} alt={collection.image.alt} fill priority sizes="16rem" className="object-cover" />
          </div>
        </div>
      </section>
      <div className="container-luxe pt-12 pb-24">
        <ShopView basePath={basePath} filters={filters} hideCategory={isCategory} />
      </div>
    </>
  );
}
