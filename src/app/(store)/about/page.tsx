import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";

export const metadata: Metadata = {
  title: "About",
  description: "RESH is an Abuja fragrance house creating perfume oils, body mists and body sprays — luxury scents chosen for character, not gender.",
  alternates: { canonical: "/about" },
};

const principles = [
  {
    title: "Character over category",
    body: "We don't design scents for a gender. We design them for a mood, a moment, a person — and let you decide who wears them.",
  },
  {
    title: "Made for our climate",
    body: "Every fragrance is tested in Abuja heat and humidity, so it lasts through the day, not just the first hour.",
  },
  {
    title: "Exceptional materials",
    body: "Oud, saffron, rose, sandalwood, musk and amber — chosen for depth and quality, blended to feel refined rather than loud.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="container-luxe pt-12 pb-16 lg:pt-20 lg:pb-24">
        <p className="eyebrow">About RESH</p>
        <h1 className="mt-4 max-w-4xl text-5xl leading-[0.98] sm:text-7xl lg:text-8xl">
          A fragrance house rooted in <em className="text-taupe-deep">Abuja</em>.
        </h1>
      </section>

      <div className="relative aspect-16/10 bg-cream sm:aspect-16/7">
        <SmartImage src="/demo/campaign/about.svg" alt="RESH perfume oil, body mist and body spray" fill priority sizes="100vw" className="object-cover" />
      </div>

      <section className="container-luxe grid gap-10 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <h2 className="text-4xl leading-[1.05] sm:text-5xl">Scent is memory, confidence and presence — worn every day.</h2>
        <div className="space-y-5 text-sm leading-relaxed text-charcoal/85 sm:text-base">
          <p>
            RESH was founded on a simple idea: everyone deserves a fragrance that feels like their own. Not a trend, not
            a label — a signature.
          </p>
          <p>
            We bring together concentrated perfume oils, luminous body mists and confident body sprays, each selected
            for quality and longevity, and presented with care. Whether you&apos;re dressing for a wedding, a meeting or
            an ordinary Tuesday, there&apos;s a RESH scent for the moment.
          </p>
          <p>
            We&apos;re based in Abuja and deliver across Nigeria — and we&apos;re always a WhatsApp message away if you&apos;d
            like help finding your scent.
          </p>
        </div>
      </section>

      <section className="border-t border-sand bg-cream">
        <ul className="container-luxe grid gap-12 py-20 md:grid-cols-3 lg:py-24">
          {principles.map((p, i) => (
            <li key={p.title}>
              <span className="font-serif text-lg text-gold-deep italic">0{i + 1}</span>
              <h3 className="mt-3 text-3xl">{p.title}</h3>
              <p className="mt-4 text-sm leading-relaxed text-taupe-deep">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-luxe flex flex-col items-center py-20 text-center lg:py-28">
        <h2 className="max-w-2xl text-4xl sm:text-5xl">Begin with a scent you&apos;ll want to keep.</h2>
        <Button asChild variant="luxe" size="xl" className="mt-10">
          <Link href="/shop">Shop the collection</Link>
        </Button>
      </section>
    </>
  );
}
