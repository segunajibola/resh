import type { Metadata } from "next";
import { MapPin, MessageCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getStoreSettings } from "@/lib/queries/catalog";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact RESH in Abuja — chat with us on WhatsApp for orders, fragrance advice and delivery questions.",
  alternates: { canonical: "/contact" },
};

const topics = [
  { label: "Help choosing a fragrance", message: "Hello RESH, I'd like help choosing a fragrance." },
  { label: "A question about my order", message: "Hello RESH, I have a question about my order. My order reference is: " },
  { label: "Gifts and bulk orders", message: "Hello RESH, I'd like to ask about gift or bulk orders." },
];

export default async function ContactPage() {
  const settings = await getStoreSettings();
  return (
    <div className="container-luxe grid gap-16 pt-12 pb-24 lg:grid-cols-2 lg:gap-24 lg:pt-20">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="mt-4 text-5xl leading-none sm:text-7xl">We&apos;d love to help.</h1>
        <p className="mt-6 max-w-md text-base leading-relaxed text-taupe-deep">
          The quickest way to reach us is WhatsApp — for fragrance advice, orders, delivery questions or anything else.
        </p>
        <Button asChild variant="luxe" size="xl" className="mt-10">
          <a href={whatsappLink("Hello RESH!", settings.whatsappNumber)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
            Chat on WhatsApp
          </a>
        </Button>
        <ul className="mt-12 flex flex-col gap-4 text-sm">
          <li className="flex items-center gap-3">
            <MessageCircle className="size-4 text-taupe-deep" strokeWidth={1.5} aria-hidden />
            {siteConfig.whatsappDisplay}
          </li>
          {settings.contactEmail && (
            <li className="flex items-center gap-3">
              <Mail className="size-4 text-taupe-deep" strokeWidth={1.5} aria-hidden />
              <a href={`mailto:${settings.contactEmail}`} className="underline underline-offset-4">
                {settings.contactEmail}
              </a>
            </li>
          )}
          <li className="flex items-center gap-3">
            <MapPin className="size-4 text-taupe-deep" strokeWidth={1.5} aria-hidden />
            {siteConfig.location}
          </li>
        </ul>
      </div>

      <div className="bg-cream p-8 sm:p-12">
        <h2 className="text-3xl">Start a conversation</h2>
        <p className="mt-3 text-sm text-taupe-deep">Choose a topic and we&apos;ll open WhatsApp with your message ready.</p>
        <ul className="mt-8 divide-y divide-sand border-y border-sand">
          {topics.map((t) => (
            <li key={t.label}>
              <a
                href={whatsappLink(t.message, settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between py-5 text-sm transition-colors hover:text-taupe-deep"
              >
                {t.label}
                <MessageCircle className="size-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
