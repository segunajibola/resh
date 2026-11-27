import { BadgeCheck } from "lucide-react";
import { RatingStars } from "@/components/store/rating-stars";
import type { Review } from "@/types/catalog";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });

/**
 * Approved reviews, rating summary and the "write a review" form slot.
 */
export function ProductReviews({ reviews, average, form }: { reviews: Review[]; average: number; form?: React.ReactNode }) {
  const counts = [5, 4, 3, 2, 1].map((star) => ({ star, n: reviews.filter((r) => r.rating === star).length }));

  return (
    <section aria-labelledby="reviews-heading" className="grid gap-12 lg:grid-cols-[18rem_1fr] lg:gap-20">
      <div>
        <p className="eyebrow">Reviews</p>
        <h2 id="reviews-heading" className="mt-3 text-4xl">
          What customers say
        </h2>
        {reviews.length > 0 ? (
          <>
            <div className="mt-6 flex items-end gap-3">
              <span className="font-serif text-6xl leading-none">{average.toFixed(1)}</span>
              <div className="pb-1">
                <RatingStars rating={average} size="md" />
                <p className="mt-1 text-xs text-taupe-deep">
                  {reviews.length} review{reviews.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <ul className="mt-6 flex flex-col gap-2" aria-label="Rating breakdown">
              {counts.map(({ star, n }) => (
                <li key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-3 tabular-nums">{star}</span>
                  <span className="h-1 flex-1 bg-sand">
                    <span className="block h-full bg-gold" style={{ width: `${reviews.length ? (n / reviews.length) * 100 : 0}%` }} />
                  </span>
                  <span className="w-4 text-right text-taupe-deep tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-6 text-sm text-taupe-deep">No reviews yet.</p>
        )}
        {form && <div className="mt-8">{form}</div>}
        <p className="mt-8 text-xs leading-relaxed text-taupe-deep">
          Reviews are written by customers and marked <span className="font-medium text-charcoal">Verified purchase</span> when
          they bought the fragrance from RESH.
        </p>
      </div>

      {reviews.length > 0 && (
        <ul className="divide-y divide-sand border-y border-sand">
          {reviews.map((r) => (
            <li key={r.id} className="py-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <RatingStars rating={r.rating} />
                <time dateTime={r.createdAt} className="text-xs text-taupe-deep">
                  {dateFmt.format(new Date(r.createdAt))}
                </time>
              </div>
              <h3 className="mt-3 font-serif text-2xl">{r.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/85">{r.body}</p>
              <p className="mt-4 flex items-center gap-3 text-xs">
                <span className="font-medium">{r.authorName}</span>
                {r.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-success">
                    <BadgeCheck className="size-3.5" strokeWidth={1.75} aria-hidden />
                    Verified purchase
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
