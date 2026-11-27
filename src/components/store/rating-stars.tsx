import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Read-only star rating. Partial stars are drawn by clipping a filled star. */
export function RatingStars({
  rating,
  count,
  size = "sm",
  className,
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const icon = size === "sm" ? "size-3" : "size-4";
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className="sr-only">
        Rated {rating.toFixed(1)} out of 5{count != null ? ` from ${count} review${count === 1 ? "" : "s"}` : ""}
      </span>
      <span className="flex" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, rating - i));
          return (
            <span key={i} className={cn("relative", icon)}>
              <Star className={cn("absolute inset-0 text-sand", icon)} fill="currentColor" strokeWidth={0} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn("text-gold", icon)} fill="currentColor" strokeWidth={0} />
              </span>
            </span>
          );
        })}
      </span>
      {count != null && (
        <span className="text-xs text-taupe-deep" aria-hidden>
          ({count})
        </span>
      )}
    </div>
  );
}
