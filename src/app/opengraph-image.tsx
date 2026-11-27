import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

// Default social-sharing image for every page without its own.
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#F3EFE7",
          color: "#25231F",
        }}
      >
        <div style={{ fontSize: 120, letterSpacing: 40, marginRight: -40 }}>RESH</div>
        <div style={{ width: 80, height: 2, background: "#B49A72", margin: "36px 0" }} />
        <div style={{ fontSize: 40, color: "#6B5E50" }}>{siteConfig.tagline}</div>
        <div style={{ fontSize: 22, letterSpacing: 6, marginTop: 28, color: "#6B5E50" }}>
          PERFUME OILS · BODY MISTS · BODY SPRAYS — ABUJA
        </div>
      </div>
    ),
    size,
  );
}
