"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { finishIntro } from "@/lib/intro";
import { at, u } from "@/lib/stage";
import { ARRIVE, TRAVEL } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

// Module state survives client-side navigation, so "Back to work" does not replay the loader.
let played = false;

/** The loader only plays when the visit starts on "/", not when coming back from a project. */
function landedOnHome() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return new URL(nav?.name ?? location.href).pathname === "/";
}

/** Frame "Loading" (68:25): counts the real load to 100% while the line grows, then hands the line to the hero. */
export function Loading() {
  const root = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useGSAP(
    () => {
      // Set only when finished or skipped: Strict Mode runs this effect twice in dev.
      if (played || !landedOnHome() || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        played = true;
        finishIntro();
        setDone(true);
        return;
      }

      const html = document.documentElement;
      html.style.overflow = "hidden";
      const el = root.current!;
      const pct = el.querySelector<HTMLElement>("[data-pct]")!;
      // The count itself runs from <head> (lib/loadProgress), so it is honest from the first frame; this plays the hand-off.
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          played = true;
          finishIntro();
          html.style.overflow = "";
          setDone(true);
        },
      });
      const play = () => tl.play();
      if ((window as { __loadDone?: boolean }).__loadDone) play();
      else window.addEventListener("load-done", play, { once: true });
      tl.to(pct, { autoAlpha: 0, y: -12, duration: 0.3, ease: TRAVEL })
        .to("[data-tail]", { scaleX: 1, duration: 0.45, ease: ARRIVE }, "<0.1")
        // The 0.4px loader line thickens to the hero's 1px line, then the hero shows through.
        .to("[data-line]", { scaleY: 2.5, duration: 0.3, ease: ARRIVE }, "<")
        .to(el, { autoAlpha: 0, duration: 0.5, ease: ARRIVE });

      return () => {
        window.removeEventListener("load-done", play);
        html.style.overflow = "";
      };
    },
    { scope: root },
  );

  if (done) return null;

  return (
    <div
      ref={root}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      suppressHydrationWarning // the head script updates the count and line before React takes over
      className="fixed inset-0 z-[60] bg-white motion-reduce:hidden"
    >
      <p data-pct suppressHydrationWarning className="ph-pct font-oswald font-bold leading-[1.482]" style={at({ l: 131, cy: 476, fs: 49.334 })}>
        0%
      </p>
      <div data-line className="absolute inset-x-0" style={{ top: `calc(50% - ${u(0.2)})`, height: `max(0.5px, ${u(0.4)})` }}>
        {/* Grows from the percentage to the right edge: the hero's line frame starts at x 254. */}
        <div data-grow suppressHydrationWarning className="ph-grow absolute inset-y-0 right-0 origin-left scale-x-0 bg-black" style={{ left: u(254) }} />
        {/* Closes the gap back to the left edge at hand-off. */}
        <div data-tail className="ph-tail absolute inset-y-0 left-0 origin-right scale-x-0 bg-black" style={{ width: u(254) }} />
      </div>
    </div>
  );
}
