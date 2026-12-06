"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { introDone } from "@/lib/intro";
import { at, u } from "@/lib/stage";

gsap.registerPlugin(useGSAP);

/**
 * The hero's {MARN}: once the loader hands over, the letters rise into place and the braces slam shut
 * on them; hovering the name springs the braces open, leaving snaps them back.
 */
export function HeroMark() {
  const root = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const [open, close] = gsap.utils.toArray<HTMLElement>("[data-brace]", el);
        const letters = gsap.utils.toArray<HTMLElement>("[data-letter]", el);
        let ready = false;

        const tl = gsap.timeline({ paused: true, onComplete: () => void (ready = true) });
        tl.from(letters, { yPercent: 105, duration: 0.9, ease: "expo.out", stagger: 0.07 })
          .from(open, { xPercent: -260, rotation: -25, autoAlpha: 0, duration: 0.5, ease: "power4.in" }, 0.25)
          .from(close, { xPercent: 260, rotation: 25, autoAlpha: 0, duration: 0.5, ease: "power4.in" }, 0.25)
          // The slam: the name shudders and the letters squash under the braces.
          .fromTo(el, { x: -10 }, { x: 0, duration: 0.6, ease: "elastic.out(1.4, 0.18)" })
          .from(letters, { scaleX: 1.08, scaleY: 0.86, duration: 0.6, ease: "elastic.out(1, 0.3)" }, "<");
        let live = true;
        introDone.then(() => {
          if (live) tl.play();
        });

        const spring = (spread: number, ease: string) => {
          if (!ready) return;
          const w = open.offsetWidth;
          gsap.to(open, { x: -w * spread, rotation: -8 * spread * 3, duration: 0.7, ease, overwrite: "auto" });
          gsap.to(close, { x: w * spread, rotation: 8 * spread * 3, duration: 0.7, ease, overwrite: "auto" });
          gsap.to(letters, { y: (i) => (spread ? -Math.sin((i + 1) * 1.3) * w * 0.12 : 0), duration: 0.7, ease, stagger: 0.03, overwrite: "auto" });
        };
        const enter = () => spring(0.35, "back.out(2.5)");
        const leave = () => spring(0, "elastic.out(1.2, 0.35)");
        el.addEventListener("pointerenter", enter);
        el.addEventListener("pointerleave", leave);
        return () => {
          live = false;
          el.removeEventListener("pointerenter", enter);
          el.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <h1 ref={root} data-cursor="hello" aria-label="{MARN}" className="ph-hero-mark whitespace-nowrap font-outfit font-bold leading-[1.26]" style={at({ l: 36, cy: 357, fs: 143.03 })}>
      <span data-brace aria-hidden className="inline-block" style={{ fontSize: u(143.03) }}>
        {"{"}
      </span>
      {/* Clipped at the bottom, so the letters rise out of the baseline. */}
      <span aria-hidden data-letters className="inline-block" style={{ fontSize: u(111.38), clipPath: "inset(-50% -10% 0 -10%)" }}>
        {[..."MARN"].map((c) => (
          <span key={c} data-letter className="inline-block">
            {c}
          </span>
        ))}
      </span>
      <span data-brace aria-hidden className="inline-block" style={{ fontSize: u(143.03) }}>
        {"}"}
      </span>
    </h1>
  );
}
