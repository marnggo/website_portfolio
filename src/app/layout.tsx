import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { CursorHint } from "@/components/CursorHint";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Transition } from "@/components/site/Transition";
import "lenis/dist/lenis.css";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--ff-schibsted", subsets: ["latin"] });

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

// Before first paint: a visit that lands on the home page plays the loader, so what it brings in starts hidden.
const INTRO = `if(location.pathname.replace(/\\/$/,"")===""&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="1"`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </head>
      <body>
        {children}
        <Transition />
        <CursorHint />
        <SmoothScroll />
      </body>
    </html>
  );
}
