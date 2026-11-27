"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, MessageCircle } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { mainNav, siteConfig } from "@/config/site";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const shopLinks = [
  { label: "Perfume Oils", href: "/collections/perfume-oils" },
  { label: "Body Mists", href: "/collections/body-mists" },
  { label: "Body Sprays", href: "/collections/body-sprays" },
  { label: "Best Sellers", href: "/collections/best-sellers" },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="inline-flex size-10 items-center justify-center transition-opacity hover:opacity-60 lg:hidden"
      >
        <Menu className="size-5" strokeWidth={1.5} aria-hidden />
      </SheetTrigger>
      <SheetContent side="left" className="w-[88vw] max-w-sm rounded-none border-sand bg-ivory p-0">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <nav aria-label="Mobile" className="flex h-full flex-col overflow-y-auto px-7 pt-16 pb-8">
          <ul className="flex flex-col">
            {mainNav.map((item) => (
              <li key={item.href} className="border-b border-sand">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={cn(
                    "block py-4 font-serif text-3xl transition-colors duration-300 hover:text-taupe-deep",
                    pathname === item.href && "italic",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="eyebrow mt-10">Shop by category</p>
          <ul className="mt-4 flex flex-col gap-3">
            {shopLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={() => setOpen(false)} className="text-sm hover:text-taupe-deep">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/account" onClick={() => setOpen(false)} className="text-sm hover:text-taupe-deep">
                Your account
              </Link>
            </li>
            <li>
              <Link href="/wishlist" onClick={() => setOpen(false)} className="text-sm hover:text-taupe-deep">
                Wishlist
              </Link>
            </li>
          </ul>
          <a
            href={whatsappLink("Hello RESH, I'd like some help choosing a fragrance.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto flex items-center gap-3 pt-10 text-sm"
          >
            <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
            Chat with us · {siteConfig.whatsappDisplay}
          </a>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
