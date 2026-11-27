import Link from "next/link";
import { MapPin, MessageCircle, Mail } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { whatsappLink } from "@/lib/whatsapp";
import type { StoreSettings } from "@/types/catalog";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "All fragrances", href: "/shop" },
      { label: "Perfume Oils", href: "/collections/perfume-oils" },
      { label: "Body Mists", href: "/collections/body-mists" },
      { label: "Body Sprays", href: "/collections/body-sprays" },
      { label: "Best Sellers", href: "/collections/best-sellers" },
    ],
  },
  {
    title: "RESH",
    links: [
      { label: "About", href: "/about" },
      { label: "Collections", href: "/collections" },
      { label: "Contact", href: "/contact" },
      { label: "Wishlist", href: "/wishlist" },
    ],
  },
  {
    title: "Customer care",
    links: [
      { label: "Track an order", href: "/track" },
      { label: "Delivery information", href: "/policies/delivery" },
      { label: "Returns policy", href: "/policies/returns" },
      { label: "Privacy policy", href: "/policies/privacy" },
      { label: "Terms & conditions", href: "/policies/terms" },
    ],
  },
];

export function SiteFooter({ settings }: { settings: StoreSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-charcoal text-sand">
      <div className="container-luxe grid gap-14 py-20 lg:grid-cols-[1.3fr_2fr]">
        <div className="max-w-sm">
          <Logo tone="light" />
          <p className="mt-6 text-sm leading-relaxed text-sand/80">{siteConfig.description}</p>
          <ul className="mt-8 flex flex-col gap-3 text-sm">
            <li>
              <a
                href={whatsappLink(undefined, settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 transition-colors hover:text-ivory"
              >
                <MessageCircle className="size-4 text-gold" strokeWidth={1.5} aria-hidden />
                WhatsApp {siteConfig.whatsappDisplay}
              </a>
            </li>
            {settings.contactEmail && (
              <li>
                <a href={`mailto:${settings.contactEmail}`} className="inline-flex items-center gap-3 hover:text-ivory">
                  <Mail className="size-4 text-gold" strokeWidth={1.5} aria-hidden />
                  {settings.contactEmail}
                </a>
              </li>
            )}
            <li className="inline-flex items-center gap-3">
              <MapPin className="size-4 text-gold" strokeWidth={1.5} aria-hidden />
              {siteConfig.location}
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-[0.6875rem] uppercase tracking-eyebrow text-gold">{col.title}</p>
              <ul className="mt-5 flex flex-col gap-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sand/85 transition-colors duration-300 hover:text-ivory">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-ivory/10">
        <div className="container-luxe flex flex-col gap-4 py-6 text-xs text-sand/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.storeName}. All rights reserved.
          </p>
          {settings.socials.length > 0 && (
            <ul className="flex gap-6">
              {settings.socials.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-ivory">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
