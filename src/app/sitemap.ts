import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://marn.works", priority: 1 },
    { url: "https://marn.works/about", priority: 0.8 },
    { url: "https://marn.works/automation", priority: 0.8 },
    ...projects.map((p) => ({ url: `https://marn.works/work/${p.slug}`, priority: 0.7 })),
  ];
}
