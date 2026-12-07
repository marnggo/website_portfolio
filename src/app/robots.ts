import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/hero-lab/" }, sitemap: "https://marn.works/sitemap.xml" };
}
