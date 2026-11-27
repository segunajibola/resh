import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";

/** Editorial split hero: headline left, campaign image right (image first on mobile). */
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ivory">
      <div className="grid lg:h-[clamp(38rem,calc(100svh-7.5rem),54rem)] lg:grid-cols-[1fr_1.05fr]">
        <div className="container-luxe order-2 flex flex-col justify-center py-14 lg:order-1 lg:mr-0 lg:max-w-none lg:py-24 lg:pr-16 xl:pl-[max(3rem,calc((100vw-90rem)/2+3rem))]">
          <p className="eyebrow animate-in fade-in slide-in-from-bottom-2 duration-700">Abuja · Fragrance House</p>
          <h1 className="mt-6 text-[3.25rem] leading-[0.95] animate-in fade-in slide-in-from-bottom-3 duration-1000 sm:text-7xl xl:text-[5.75rem]">
            Find Your <em className="text-taupe-deep">Signature</em> Scent.
          </h1>
          <p className="mt-7 max-w-md text-base leading-relaxed text-taupe-deep animate-in fade-in duration-1000">
            Perfume oils, body mists and sprays composed with rare oud, soft musks and luminous florals — chosen for
            character, made to be remembered.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="luxe" size="xl">
              <Link href="/shop">Shop Collection</Link>
            </Button>
            <Button asChild variant="luxe-outline" size="xl">
              <Link href="/collections">Explore Fragrances</Link>
            </Button>
          </div>
        </div>
        <div className="relative order-1 aspect-4/5 bg-sand sm:aspect-16/11 lg:order-2 lg:aspect-auto">
          <SmartImage
            src="/demo/campaign/hero.svg"
            alt="RESH perfume oil and body mist on stone plinths in warm light"
            fill
            priority
            sizes="(min-width: 1024px) 52vw, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
