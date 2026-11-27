import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { WishlistSync } from "@/components/account/wishlist-sync";
import { CartSync } from "@/components/account/cart-sync";
import { getStoreSettings } from "@/lib/queries/catalog";

/**
 * Storefront shell. "(store)" is a route group: it shares this layout
 * without adding "/store" to URLs. The admin dashboard (Phase 6) gets its
 * own, separate layout.
 */
export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const settings = await getStoreSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 bg-charcoal px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AnnouncementBar message={settings.announcement} />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFloat number={settings.whatsappNumber} />
      <CartDrawer />
      <WishlistSync />
      <CartSync />
    </>
  );
}
