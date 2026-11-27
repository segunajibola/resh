import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Props = {
  amountMinor: number;
  compareAtMinor?: number | null;
  /** Show "From" before the price (products with several sizes). */
  from?: boolean;
  className?: string;
};

export function Price({ amountMinor, compareAtMinor, from, className }: Props) {
  const reduced = compareAtMinor != null && compareAtMinor > amountMinor;
  return (
    <p className={cn("flex items-baseline gap-2 tabular-nums", className)}>
      {from && <span className="text-xs text-taupe-deep">From</span>}
      <span className={cn(reduced && "text-gold-deep")}>{formatMoney(amountMinor)}</span>
      {reduced && (
        <span className="text-xs text-taupe-deep line-through">
          <span className="sr-only">Was </span>
          {formatMoney(compareAtMinor)}
        </span>
      )}
    </p>
  );
}
