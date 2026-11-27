import Link from "next/link";
import { X } from "lucide-react";
import { ProductGrid } from "@/components/store/product-grid";
import { Button } from "@/components/ui/button";
import { getBrands, getCategories, searchProducts } from "@/lib/queries/catalog";
import { shopHref, toggleValue } from "@/lib/catalog/shop-url";
import { activeFilterCount, GENDERS } from "@/lib/validation/shop";
import { formatMoney } from "@/lib/money";
import type { ProductFilters } from "@/types/catalog";
import { ShopFilters } from "./shop-filters";
import { MobileFilters } from "./mobile-filters";
import { SortSelect } from "./sort-select";
import { Pagination } from "./pagination";

type Props = {
  basePath: string;
  filters: ProductFilters;
  hideCategory?: boolean;
};

/**
 * The product listing used by /shop and /collections/[slug]:
 * sidebar filters (desktop), filter sheet (mobile), sort, active-filter
 * chips, results grid and pagination.
 */
export async function ShopView({ basePath, filters, hideCategory }: Props) {
  const [result, brands, categories] = await Promise.all([searchProducts(filters), getBrands(), getCategories()]);

  // Removable chips for each active filter.
  const chips: { label: string; href: string }[] = [];
  if (filters.q) chips.push({ label: `“${filters.q}”`, href: shopHref(basePath, filters, { q: undefined }) });
  filters.gender?.forEach((g) =>
    chips.push({ label: GENDERS.find((x) => x.value === g)!.label, href: shopHref(basePath, filters, { gender: toggleValue(filters.gender, g) }) }),
  );
  filters.category?.forEach((c) =>
    chips.push({ label: categories.find((x) => x.slug === c)?.name ?? c, href: shopHref(basePath, filters, { category: toggleValue(filters.category, c) }) }),
  );
  filters.brand?.forEach((b) =>
    chips.push({ label: brands.find((x) => x.slug === b)?.name ?? b, href: shopHref(basePath, filters, { brand: toggleValue(filters.brand, b) }) }),
  );
  if (filters.minPrice != null || filters.maxPrice != null) {
    const lo = filters.minPrice != null ? formatMoney(filters.minPrice * 100) : "₦0";
    const hi = filters.maxPrice != null ? formatMoney(filters.maxPrice * 100) : "any";
    chips.push({ label: `${lo} – ${hi}`, href: shopHref(basePath, filters, { minPrice: undefined, maxPrice: undefined }) });
  }
  if (filters.inStock) chips.push({ label: "In stock", href: shopHref(basePath, filters, { inStock: undefined }) });

  const clearAll = shopHref(basePath, { sort: filters.sort, page: 1 });
  const filterProps = { basePath, filters, brands, categories, hideCategory };
  // Re-mount the filter panel when the price filter changes elsewhere (e.g. a chip is removed) so its inputs reset.
  const filterKey = `${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}`;

  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-14">
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="sticky top-28">
          <ShopFilters key={filterKey} {...filterProps} />
        </div>
      </aside>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
          <p className="text-sm text-taupe-deep" aria-live="polite">
            {result.total} {result.total === 1 ? "fragrance" : "fragrances"}
          </p>
          <div className="flex items-center gap-2">
            <MobileFilters key={filterKey} {...filterProps} total={result.total} activeCount={activeFilterCount(filters)} />
            <SortSelect basePath={basePath} filters={filters} />
          </div>
        </div>

        {chips.length > 0 && (
          <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  scroll={false}
                  className="inline-flex items-center gap-1.5 bg-cream px-3 py-1.5 text-xs transition-colors hover:bg-sand"
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label}
                  <X className="size-3" aria-hidden />
                </Link>
              </li>
            ))}
            <li>
              <Link href={clearAll} scroll={false} className="px-2 text-xs underline underline-offset-4 hover:text-taupe-deep">
                Clear all
              </Link>
            </li>
          </ul>
        )}

        {result.items.length > 0 ? (
          <ProductGrid products={result.items} priorityCount={3} className="mt-10 lg:grid-cols-3" />
        ) : (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <p className="font-serif text-3xl">No fragrances match</p>
            <p className="max-w-sm text-sm text-taupe-deep">
              Try removing a filter or searching for something else — or ask us on WhatsApp and we&apos;ll help you find it.
            </p>
            <Button asChild variant="luxe-outline" size="xl" className="mt-2">
              <Link href={clearAll}>Clear filters</Link>
            </Button>
          </div>
        )}

        <Pagination basePath={basePath} filters={filters} page={result.page} pageCount={result.pageCount} />
      </div>
    </div>
  );
}
