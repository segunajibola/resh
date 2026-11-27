import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";

export function BrandStory() {
  return (
    <section aria-labelledby="story-heading" className="bg-charcoal text-sand">
      <div className="container-luxe grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <div className="relative aspect-4/5 overflow-hidden">
          <SmartImage
            src="/demo/campaign/story.svg"
            alt="A RESH perfume oil glowing in warm evening light"
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="max-w-lg">
          <p className="text-[0.6875rem] uppercase tracking-eyebrow text-gold">The RESH approach</p>
          <h2 id="story-heading" className="mt-5 text-4xl leading-[1.05] text-ivory sm:text-6xl">
            Scent is the most <em>personal</em> thing you wear.
          </h2>
          <div className="mt-8 space-y-5 text-sm leading-relaxed text-sand/85 sm:text-base">
            <p>
              RESH began in Abuja with a simple belief: a beautiful fragrance shouldn&apos;t be defined by gender, price
              tag or trend. It should feel like you.
            </p>
            <p>
              We select and compose concentrated perfume oils, airy body mists and confident sprays around exceptional
              materials — oud, saffron, rose, sandalwood and musk — and we test every one in our own climate, so it
              lasts through the heat of the day.
            </p>
          </div>
          <Button asChild variant="luxe-light" size="xl" className="mt-10">
            <Link href="/about">Our story</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
