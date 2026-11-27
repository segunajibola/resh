import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SmartImage } from "./smart-image";
import { cn } from "@/lib/utils";

type Props = {
  href: string;
  title: string;
  subtitle?: string;
  image: { url: string; alt: string };
  sizes?: string;
  className?: string;
};

/** Image tile with a caption underneath — collections and "shop by" links. */
export function CollectionTile({ href, title, subtitle, image, sizes = "(min-width: 1024px) 25vw, 50vw", className }: Props) {
  return (
    <Link href={href} className={cn("group block", className)}>
      <div className="relative aspect-4/5 overflow-hidden bg-cream">
        <SmartImage
          src={image.url}
          alt={image.alt}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-1000 ease-luxe group-hover:scale-[1.04]"
        />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl leading-tight">{title}</h3>
          {subtitle && <p className="mt-1 text-xs text-taupe-deep">{subtitle}</p>}
        </div>
        <ArrowRight
          className="size-4 shrink-0 -translate-x-1 opacity-0 transition-all duration-500 ease-luxe group-hover:translate-x-0 group-hover:opacity-100"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
    </Link>
  );
}
