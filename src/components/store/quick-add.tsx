"use client";

import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cartActions, type CartLine } from "@/lib/client/cart";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Line = Omit<CartLine, "quantity">;

/** Add to bag straight from a product card. Multi-size products show a size menu. */
export function QuickAdd({ productName, lines, className }: { productName: string; lines: Line[]; className?: string }) {
  const available = lines.filter((l) => l.stock > 0);
  const base =
    "inline-flex items-center justify-center gap-2 bg-ivory/95 text-charcoal backdrop-blur-sm transition-all duration-300 ease-luxe hover:bg-charcoal hover:text-ivory disabled:pointer-events-none disabled:opacity-70 " +
    "size-10 rounded-full lg:h-11 lg:w-full lg:rounded-none text-[0.6875rem] uppercase tracking-eyebrow";

  function add(line: Line) {
    const added = cartActions.add(line, 1);
    if (added > 0) {
      toast.success(`${line.name}${line.fixedSize ? "" : ` (${line.size})`} added to your bag`);
      cartActions.open();
    } else {
      toast.error(`You already have the maximum available of ${line.name} in your bag`);
    }
  }

  if (available.length === 0) {
    return (
      <button type="button" disabled className={cn(base, className)} aria-label={`${productName} is sold out`}>
        <span className="hidden lg:inline">Sold out</span>
        <ShoppingBag className="size-4 lg:hidden" strokeWidth={1.5} aria-hidden />
      </button>
    );
  }

  if (lines.length === 1) {
    return (
      <button type="button" onClick={() => add(lines[0])} className={cn(base, className)} aria-label={`Add ${productName} to bag`}>
        <ShoppingBag className="size-4" strokeWidth={1.5} aria-hidden />
        <span className="hidden lg:inline">Add to bag</span>
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(base, className)} aria-label={`Choose a size of ${productName} to add to bag`}>
        <ShoppingBag className="size-4" strokeWidth={1.5} aria-hidden />
        <span className="hidden lg:inline">Add to bag</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-none">
        <DropdownMenuLabel className="text-[0.6875rem] uppercase tracking-eyebrow text-taupe-deep">Select size</DropdownMenuLabel>
        {lines.map((l) => (
          <DropdownMenuItem
            key={l.variantId}
            disabled={l.stock <= 0}
            onSelect={() => add(l)}
            className="flex justify-between rounded-none py-2.5"
          >
            <span>{l.size}</span>
            <span className="tabular-nums text-taupe-deep">{l.stock > 0 ? formatMoney(l.priceMinor) : "Sold out"}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
