import type { Metadata } from "next";
import { Inter, Oswald, Outfit } from "next/font/google";
import { CursorHint } from "@/components/CursorHint";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SmoothScroll } from "@/components/SmoothScroll";
import { LOAD_PROGRESS } from "@/lib/loadProgress";
import "lenis/dist/lenis.css";
import "./globals.css";

const outfit = Outfit({ variable: "--ff-outfit", subsets: ["latin"], weight: ["400", "700", "900"] });
const inter = Inter({ variable: "--ff-inter", subsets: ["latin"], weight: ["400", "700"] });
const oswald = Oswald({ variable: "--ff-oswald", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://marn.works"),
  title: "Marione Ralph Galman {MARN} | Designer & Developer",
  description: "Marione Ralph Galman (Marione Galman, MARN) is a designer and developer based in the Philippines, working globally.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "MARN", title: "Marione Ralph Galman {MARN}" },
};

// Tells Google that marn.works, LinkedIn and GitHub are the same person, under every name people search.
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Marione Ralph Galman",
  alternateName: ["Marione Galman", "MARN"],
  url: "https://marn.works",
  email: "mailto:hello@marn.works",
  jobTitle: "Designer and Developer",
  address: { "@type": "PostalAddress", addressCountry: "PH" },
  sameAs: ["https://www.linkedin.com/in/marione-galman/", "https://github.com/marnggo"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${inter.variable} ${oswald.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOAD_PROGRESS }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </head>
      <body>
        {children}
        
        <CursorHint />
        <ScrollProgress />
        <SmoothScroll />
      </body>
    </html>
  );
}
