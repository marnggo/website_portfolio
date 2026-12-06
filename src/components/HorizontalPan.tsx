"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";
import { pans, scrollTarget } from "@/lib/scrollTarget";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Panels side by side, pinned while vertical scrolling pans them sideways (GSAP ScrollTrigger).
 * Under reduced motion, and on phones, they simply stack, as in the static build.
 */
export function HorizontalPan({ children, hold = 0 }: { children: ReactNode; /** extra scroll, in panel widths, the last panel stays pinned before the page moves on */ hold?: number }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      // Phones stack the panels: a sideways pan fights the thumb.
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
        const el = root.current!;
        const track = el.firstElementChild as HTMLElement;
        el.dataset.pan = "on"; // switches the CSS to a row of full-width panels
        const dist = () => track.scrollWidth - el.clientWidth;
        // One time unit per panel; the pin runs `hold` units past the pan so the last panel rests before the page moves on.
        const steps = track.children.length - 1;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${(dist() * (steps + hold)) / steps}`,
            pin: true,
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        });
        tl.to(track, { x: () => -dist(), ease: "none", duration: steps }).to({}, { duration: hold });
        pans.set(el, tl.scrollTrigger!);
        // Keyboard focus in another panel: scroll the page to where that panel fills the screen.
        const onFocus = (e: FocusEvent) => {
          const y = scrollTarget(e.target as Element);
          if (Math.abs(y - window.scrollY) > 1) window.scrollTo(0, y);
        };
        el.addEventListener("focusin", onFocus);
        return () => {
          el.removeEventListener("focusin", onFocus);
          pans.delete(el);
          delete el.dataset.pan;
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="pan">
      <div data-track>{children}</div>
    </div>
  );
}
