"use client";

import { useRef, useState } from "react";
import { SmartImage } from "@/components/store/smart-image";
import type { ProductImage } from "@/types/catalog";
import { cn } from "@/lib/utils";

/**
 * Product images. Mobile: swipeable strip with position dots.
 * Desktop: large image with a column of thumbnails.
 */
export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);

  function onScroll() {
    const el = strip.current;
    if (!el) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  }

  return (
    <div className="lg:grid lg:grid-cols-[5rem_1fr] lg:gap-4">
      {/* Desktop thumbnails */}
      <ul className="hidden flex-col gap-3 lg:flex" aria-label="Product images">
        {images.map((img, i) => (
          <li key={img.url}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-current={active === i}
              className={cn(
                "relative block aspect-4/5 w-full overflow-hidden bg-cream transition-opacity duration-300",
                active === i ? "ring-1 ring-charcoal ring-offset-2 ring-offset-ivory" : "opacity-60 hover:opacity-100",
              )}
            >
              <SmartImage src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>

      {/* Desktop main image */}
      <div className="relative hidden aspect-4/5 overflow-hidden bg-cream lg:block">
        {images.map((img, i) => (
          <SmartImage
            key={img.url}
            src={img.url}
            alt={img.alt || name}
            fill
            priority={i === 0}
            sizes="(min-width: 1024px) 45vw, 100vw"
            className={cn("object-cover transition-opacity duration-500 ease-luxe", active === i ? "opacity-100" : "opacity-0")}
            aria-hidden={active !== i}
          />
        ))}
      </div>

      {/* Mobile swipe strip */}
      <div className="lg:hidden">
        <div
          ref={strip}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <div key={img.url} className="relative aspect-4/5 w-full shrink-0 snap-center bg-cream">
              <SmartImage src={img.url} alt={img.alt || name} fill priority={i === 0} sizes="100vw" className="object-cover" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-4 flex justify-center gap-2" aria-hidden>
            {images.map((img, i) => (
              <span key={img.url} className={cn("h-px w-6 transition-colors", active === i ? "bg-charcoal" : "bg-sand")} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
