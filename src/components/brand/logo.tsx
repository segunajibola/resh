import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * RESH wordmark. Typeset placeholder until the official logo file is
 * supplied — then replace the <span> with <Image src="/brand/logo.svg" … />.
 */
export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      aria-label="RESH — home"
      className={cn(
        "inline-flex items-center font-serif text-[1.75rem] leading-none font-medium tracking-[0.32em] transition-opacity duration-300 hover:opacity-75",
        tone === "dark" ? "text-charcoal" : "text-ivory",
        className,
      )}
    >
      {/* letter-spacing adds space after the last letter; offset it so the word stays centred */}
      <span className="-mr-[0.32em]">RESH</span>
    </Link>
  );
}
