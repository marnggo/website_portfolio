import type { Metadata } from "next";
import { Contact } from "@/components/contact/Contact";

export const metadata: Metadata = {
  title: "Contact | Marione Ralph Galman {MARN}",
  description: "Email hello@marn.works with what you're making. Based in the Philippines, working in any time zone.",
  alternates: { canonical: "/contact" },
};

/** Frames 09 (desktop) and 15 (phone). */
export default function ContactPage() {
  return <Contact />;
}
