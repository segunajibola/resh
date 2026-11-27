import type { Testimonial } from "@/types/catalog";
import { SectionHeading } from "@/components/store/section-heading";

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="testimonials-heading" className="bg-cream">
      <div className="container-luxe py-20 lg:py-28">
        <SectionHeading id="testimonials-heading" eyebrow="In their words" title="Worn and loved" align="center" />
        <ul className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {items.map((t) => (
            <li key={t.id}>
              <figure className="flex h-full flex-col border-t border-taupe/40 pt-8">
                <span aria-hidden className="font-serif text-5xl leading-none text-gold">
                  &ldquo;
                </span>
                <blockquote className="mt-2 font-serif text-xl leading-snug sm:text-2xl">{t.quote}</blockquote>
                <figcaption className="mt-auto pt-8 text-xs text-taupe-deep">
                  <span className="font-medium text-charcoal">{t.authorName}</span>
                  {t.location ? `, ${t.location}` : ""} · wears {t.productName}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
