"use client";

import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { shopHref } from "@/lib/catalog/shop-url";
import { SORT_OPTIONS } from "@/lib/validation/shop";
import type { ProductFilters, SortOption } from "@/types/catalog";

export function SortSelect({ basePath, filters }: { basePath: string; filters: ProductFilters }) {
  const router = useRouter();
  return (
    <Select value={filters.sort} onValueChange={(v) => router.push(shopHref(basePath, filters, { sort: v as SortOption }), { scroll: false })}>
      <SelectTrigger aria-label="Sort products" className="h-10 min-w-44 rounded-none border-sand bg-transparent text-xs">
        <span className="text-taupe-deep">Sort:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" className="rounded-none">
        {SORT_OPTIONS.map((o) => (
          <SelectItem key={o.value} value={o.value} className="rounded-none text-sm">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
