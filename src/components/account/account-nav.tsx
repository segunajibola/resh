"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/account", label: "Profile" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/wishlist", label: "Wishlist" },
];

export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account">
      <ul className="flex gap-6 overflow-x-auto border-b border-sand pb-3 lg:flex-col lg:gap-1 lg:border-0 lg:pb-0">
        {items.map((item) => {
          const active = item.href === "/account" ? pathname === "/account" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block py-1 text-sm whitespace-nowrap transition-colors lg:py-2",
                  active ? "font-medium text-charcoal underline underline-offset-8 lg:no-underline" : "text-taupe-deep hover:text-charcoal",
                  active && "lg:border-l lg:border-charcoal lg:pl-3",
                  !active && "lg:pl-3",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
