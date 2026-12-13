import type { Metadata } from "next";
import { About } from "@/components/about/About";

export const metadata: Metadata = {
  title: "About | Marione Ralph Galman {MARN}",
  description: "What MARN does, software, design and AI engineering and graphic design, with a small thing to play with for each.",
  alternates: { canonical: "/about" },
  openGraph: { type: "website", url: "/about", siteName: "MARN", title: "About MARN" },
};

export default function AboutPage() {
  return <About className="" />;
}
