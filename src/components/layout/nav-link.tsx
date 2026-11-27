"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Desktop nav link with a hairline underline that grows on hover / marks the current section. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative py-2 text-[0.6875rem] uppercase tracking-eyebrow transition-colors duration-300",
        "after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:bg-charcoal after:transition-transform after:duration-500 after:ease-luxe",
        active ? "after:scale-x-100" : "text-charcoal/80 after:scale-x-0 hover:text-charcoal hover:after:scale-x-100",
      )}
    >
      {children}
    </Link>
  );
}
