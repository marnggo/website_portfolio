import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "export", // static site for GitHub Pages
  devIndicators: false, // hides the Next.js badge
  // 90 for the project screenshots: UI text smears at the default 75.
  images: { qualities: [75, 90], unoptimized: true }, // unoptimized: no image server on GitHub Pages
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
