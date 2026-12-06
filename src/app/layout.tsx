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
  title: "{MARN} Marione Galman",
  description: "Based in the Philippines. Working Globally.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${inter.variable} ${oswald.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOAD_PROGRESS }} />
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
