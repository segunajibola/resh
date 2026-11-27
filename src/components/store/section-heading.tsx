import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
  link?: { href: string; label: string };
  align?: "left" | "center";
  className?: string;
  id?: string;
};

export function SectionHeading({ eyebrow, title, description, link, align = "left", className, id }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "items-center text-center sm:flex-col sm:items-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id} className="mt-3 text-4xl leading-[1.05] sm:text-5xl">
          {title}
        </h2>
        {description && <p className="mt-4 text-sm leading-relaxed text-taupe-deep sm:text-base">{description}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="group inline-flex shrink-0 items-center gap-2 border-b border-charcoal/30 pb-1 text-[0.6875rem] uppercase tracking-eyebrow transition-colors duration-300 hover:border-charcoal"
        >
          {link.label}
          <ArrowRight className="size-3.5 transition-transform duration-300 ease-luxe group-hover:translate-x-1" aria-hidden />
        </Link>
      )}
    </div>
  );
}
