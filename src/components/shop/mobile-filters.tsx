"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ShopFilters } from "./shop-filters";

type Props = React.ComponentProps<typeof ShopFilters> & { activeCount: number; total: number };

/** "Filters" button + bottom-up panel on phones and tablets. */
export function MobileFilters({ activeCount, total, ...props }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex h-10 items-center gap-2 border border-sand px-4 text-xs lg:hidden">
        <SlidersHorizontal className="size-3.5" strokeWidth={1.5} aria-hidden />
        Filters
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-charcoal text-[0.625rem] text-ivory">
            {activeCount}
          </span>
        )}
      </SheetTrigger>
      <SheetContent side="left" className="w-[88vw] max-w-sm overflow-y-auto rounded-none border-sand bg-ivory px-6 pt-14 pb-10">
        <SheetTitle className="mb-6 font-serif text-3xl font-normal">Filters</SheetTitle>
        <ShopFilters {...props} />
        <Button type="button" variant="luxe" size="xl" className="sticky bottom-0 mt-8 w-full" onClick={() => setOpen(false)}>
          Show {total} {total === 1 ? "result" : "results"}
        </Button>
      </SheetContent>
    </Sheet>
  );
}
