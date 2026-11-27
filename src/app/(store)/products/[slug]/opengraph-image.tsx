import { ImageResponse } from "next/og";
import { getProductBySlug } from "@/lib/queries/catalog";
import { minPrice } from "@/lib/catalog/filter";

// Per-product sharing card (WhatsApp, Instagram, X previews).
export const alt = "RESH fragrance";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProductOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FAF9F6", color: "#25231F" }}>
        <div style={{ width: 420, height: "100%", background: "#E6D9C7", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 200, height: 200, borderRadius: 200, background: "#B49A72", opacity: 0.55 }} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px" }}>
          <div style={{ fontSize: 24, letterSpacing: 8, color: "#6B5E50" }}>{(product?.brand.name ?? "RESH").toUpperCase()}</div>
          <div style={{ fontSize: 88, lineHeight: 1, marginTop: 24 }}>{product?.name ?? "RESH"}</div>
          {product && (
            <>
              <div style={{ fontSize: 30, color: "#6B5E50", marginTop: 28 }}>{product.tagline}</div>
              <div style={{ fontSize: 30, marginTop: 40 }}>
                {/* The built-in OG font has no ₦ glyph, so the price uses the currency code. */}
                {`${product.category.singular} · from NGN ${(minPrice(product) / 100).toLocaleString("en-NG")}`}
              </div>
            </>
          )}
        </div>
      </div>
    ),
    size,
  );
}
