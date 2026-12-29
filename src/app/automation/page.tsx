import type { Metadata } from "next";
import { Automation } from "@/components/automation/Automation";

export const metadata: Metadata = {
  title: "AI Automation | Marione Ralph Galman {MARN}",
  description: "Six AI automation workflows by MARN, from overdue invoices to security alerts. Three are built and tested, and each shows where a person decides and what happens when something breaks.",
  alternates: { canonical: "/automation" },
  openGraph: { type: "website", url: "/automation", siteName: "MARN", title: "AI Automation by MARN" },
};

export default function AutomationPage() {
  return <Automation />;
}
