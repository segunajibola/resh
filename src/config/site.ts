/**
 * Static brand defaults.
 *
 * From Phase 3 the admin can override most of these in Store Settings
 * (store_settings table). These values are the fallback used before the
 * database is connected, and for SEO defaults at build time.
 */
export const siteConfig = {
  name: "RESH",
  tagline: "Find Your Signature Scent.",
  description:
    "RESH is an Abuja fragrance house offering perfume oils, body mists and body sprays — luxury scents chosen for character, not gender.",
  location: "Abuja, Nigeria",
  /** International format, digits only — used to build https://wa.me/<number> links. */
  whatsappNumber: "2348137123400",
  /** Human-readable form for display. */
  whatsappDisplay: "+234 813 712 3400",
  defaultCurrency: "NGN",
  locale: "en-NG",
} as const;

/** Primary navigation — shared by the desktop header and the mobile menu. */
export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Collections", href: "/collections" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;
