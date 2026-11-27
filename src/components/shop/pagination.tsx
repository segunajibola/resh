import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shopHref } from "@/lib/catalog/shop-url";
import type { ProductFilters } from "@/types/catalog";
import { cn } from "@/lib/utils";

/** Page numbers with ellipses: 1 … 4 5 6 … 12 */
function pageList(current: number, count: number): (number | "…")[] {
  const pages = new Set([1, count, current - 1, current, current + 1].filter((p) => p >= 1 && p <= count));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export function Pagination({ basePath, filters, page, pageCount }: { basePath: string; filters: ProductFilters; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const link = "inline-flex size-10 items-center justify-center text-sm transition-colors duration-300";
  return (
    <nav aria-label="Pagination" className="mt-16 flex items-center justify-center gap-1">
      {page > 1 && (
        <Link href={shopHref(basePath, filters, { page: page - 1 })} className={cn(link, "hover:bg-cream")} aria-label="Previous page">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      )}
      {pageList(page, pageCount).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className={cn(link, "text-taupe-deep")} aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={p}
            href={shopHref(basePath, filters, { page: p })}
            aria-current={p === page ? "page" : undefined}
            className={cn(link, p === page ? "bg-charcoal text-ivory" : "hover:bg-cream")}
          >
            {p}
          </Link>
        ),
      )}
      {page < pageCount && (
        <Link href={shopHref(basePath, filters, { page: page + 1 })} className={cn(link, "hover:bg-cream")} aria-label="Next page">
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </nav>
  );
}
