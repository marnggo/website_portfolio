import type { ReactNode } from "react";
import { FadeContent } from "@/components/FadeContent";
import { u } from "@/lib/stage";

/** One plain sentence between the work and the footer: what I take on and how to start. Left-aligned with the hero. */
export function Quote({ children }: { children: ReactNode }) {
  return (
    <section className="ph-quote relative w-full bg-white" style={{ padding: `${u(96)} ${u(40)}` }}>
      <FadeContent blur>
        <p className="ph-quote-text font-outfit font-bold leading-[1.1] text-balance" style={{ fontSize: u(44), maxWidth: u(940) }}>
          {children}
        </p>
      </FadeContent>
    </section>
  );
}
