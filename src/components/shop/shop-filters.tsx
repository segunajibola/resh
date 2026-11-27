"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { shopHref, toggleValue, type FilterPatch } from "@/lib/catalog/shop-url";
import { GENDERS } from "@/lib/validation/shop";
import type { Brand, Category, ProductFilters } from "@/types/catalog";
import { cn } from "@/lib/utils";

type Props = {
  basePath: string;
  filters: ProductFilters;
  categories: Category[];
  brands: Brand[];
  /** Hide the category group (e.g. on a category collection page). */
  hideCategory?: boolean;
  onNavigate?: () => void;
};

const PRICE_RANGES: { label: string; min?: number; max?: number }[] = [
  { label: "Under ₦10,000", max: 10000 },
  { label: "₦10,000 – ₦20,000", min: 10000, max: 20000 },
  { label: "₦20,000 – ₦30,000", min: 20000, max: 30000 },
  { label: "Over ₦30,000", min: 30000 },
];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-sand py-6 first:pt-0">
      <legend className="mb-4 text-[0.6875rem] uppercase tracking-eyebrow">{title}</legend>
      <div className="flex flex-col gap-3">{children}</div>
    </fieldset>
  );
}

function Option({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} className="rounded-none border-charcoal/40" />
      <label htmlFor={id} className="cursor-pointer text-sm text-charcoal/90">
        {label}
      </label>
    </div>
  );
}

/**
 * Filter panel (desktop sidebar and mobile sheet). Every change updates the
 * URL; the server re-renders the results. Filters combine with each other.
 */
export function ShopFilters({ basePath, filters, categories, brands, hideCategory, onNavigate }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [min, setMin] = useState(filters.minPrice?.toString() ?? "");
  const [max, setMax] = useState(filters.maxPrice?.toString() ?? "");

  function go(patch: FilterPatch) {
    startTransition(() => router.push(shopHref(basePath, filters, patch), { scroll: false }));
    onNavigate?.();
  }

  function applyPrice(e: React.FormEvent) {
    e.preventDefault();
    const lo = min ? Math.max(0, Math.floor(Number(min))) : undefined;
    const hi = max ? Math.max(0, Math.floor(Number(max))) : undefined;
    // If someone types the range backwards, swap it rather than show nothing.
    const [a, b] = lo != null && hi != null && lo > hi ? [hi, lo] : [lo, hi];
    go({ minPrice: Number.isFinite(a) ? a : undefined, maxPrice: Number.isFinite(b) ? b : undefined });
  }

  return (
    <div className={cn("transition-opacity duration-300", pending && "opacity-60")} aria-busy={pending}>
      <Group title="Availability">
        <Option id="f-stock" label="In stock only" checked={Boolean(filters.inStock)} onChange={() => go({ inStock: !filters.inStock || undefined })} />
      </Group>

      <Group title="Fragrance for">
        {GENDERS.map((g) => (
          <Option
            key={g.value}
            id={`f-g-${g.value}`}
            label={g.label}
            checked={filters.gender?.includes(g.value) ?? false}
            onChange={() => go({ gender: toggleValue(filters.gender, g.value) })}
          />
        ))}
      </Group>

      {!hideCategory && (
        <Group title="Category">
          {categories.map((c) => (
            <Option
              key={c.slug}
              id={`f-c-${c.slug}`}
              label={c.name}
              checked={filters.category?.includes(c.slug) ?? false}
              onChange={() => go({ category: toggleValue(filters.category, c.slug) })}
            />
          ))}
        </Group>
      )}

      <Group title="Brand">
        {brands.map((b) => (
          <Option
            key={b.slug}
            id={`f-b-${b.slug}`}
            label={b.name}
            checked={filters.brand?.includes(b.slug) ?? false}
            onChange={() => go({ brand: toggleValue(filters.brand, b.slug) })}
          />
        ))}
      </Group>

      <Group title="Price">
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map((r) => {
            const active = filters.minPrice === r.min && filters.maxPrice === r.max;
            return (
              <button
                key={r.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMin(r.min?.toString() ?? "");
                  setMax(r.max?.toString() ?? "");
                  go(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: r.min, maxPrice: r.max });
                }}
                className={cn(
                  "border px-3 py-1.5 text-xs transition-colors duration-300",
                  active ? "border-charcoal bg-charcoal text-ivory" : "border-sand hover:border-charcoal",
                )}
              >
                {r.label}
              </button>
            );
          })}
        </div>
        <form onSubmit={applyPrice} className="mt-2 flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1 text-xs text-taupe-deep">
            Min (₦)
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              value={min}
              onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))}
              className="h-10 w-full border border-sand bg-transparent px-2 text-sm text-charcoal outline-none focus:border-charcoal"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-xs text-taupe-deep">
            Max (₦)
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              value={max}
              onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))}
              className="h-10 w-full border border-sand bg-transparent px-2 text-sm text-charcoal outline-none focus:border-charcoal"
            />
          </label>
          <Button type="submit" variant="luxe-outline" className="h-10 px-3">
            Apply
          </Button>
        </form>
      </Group>
    </div>
  );
}
