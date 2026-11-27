import Image, { type ImageProps } from "next/image";

/**
 * next/image wrapper used for every product and campaign image.
 * SVG demo art is served as-is (it's already tiny and resolution-independent);
 * real photos (JPG/PNG/WebP from Supabase Storage) get Next's optimisation —
 * resizing, AVIF/WebP conversion and lazy loading.
 */
export function SmartImage({ alt, ...props }: ImageProps) {
  const src = typeof props.src === "string" ? props.src : "";
  return <Image alt={alt} {...props} unoptimized={props.unoptimized ?? src.endsWith(".svg")} />;
}
