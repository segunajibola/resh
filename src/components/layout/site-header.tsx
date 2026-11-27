import { Logo } from "@/components/brand/logo";
import { mainNav } from "@/config/site";
import { HeaderActions } from "./header-actions";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";

/**
 * Sticky header: menu (mobile) · nav (desktop) | centred logo | search, wishlist, bag.
 * A three-column grid keeps the logo optically centred at every width.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-sand/70 bg-ivory/90 backdrop-blur-md">
      <div className="container-luxe grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:h-20">
        <div className="flex items-center">
          <MobileNav />
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-8">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <NavLink href={item.href}>{item.label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <Logo className="text-2xl lg:text-[1.75rem]" />
        <div className="flex justify-end">
          <HeaderActions />
        </div>
      </div>
    </header>
  );
}
