import { FadeContent } from "@/components/FadeContent";
import { u } from "@/lib/stage";

/** Frames "Transition Quote" (68:154) and "Transition Quote 2" (68:156): 1440 x 393. */
export function Quote({ lines, top, height = 393 }: { lines: string[]; top: number; height?: number }) {
  return (
    <section className="ph-quote relative w-full overflow-hidden bg-white" style={{ height: u(height) }}>
      <blockquote
        className="ph-quote-text text-center font-outfit font-bold leading-[1.26] whitespace-nowrap"
        style={{ paddingTop: u(top), fontSize: u(79.63) }}
      >
        {lines.map((l, i) => (
          <FadeContent key={l} blur delay={i * 180}>
            <p>{l}</p>
          </FadeContent>
        ))}
      </blockquote>
    </section>
  );
}
