import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private / per-user areas and API endpoints shouldn't be indexed.
      disallow: ["/admin", "/account", "/checkout", "/cart", "/wishlist", "/order/", "/api/"],
    },
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
