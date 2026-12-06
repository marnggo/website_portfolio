"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { finishIntro } from "@/lib/intro";
import { at } from "@/lib/stage";
import { ARRIVE, TRAVEL } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

// Module state survives client-side navigation, so "Back to work" does not replay the loader.
let played = false;

/** The loader only plays when the visit starts on "/", not when coming back from a project. */
function landedOnHome() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return new URL(nav?.name ?? location.href).pathname === "/";
}

/** Frame "Loading" (68:25): counts the real load to 100%, then fades out to the hero. */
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
      const pct = el.querySelector<HTMLElement>("[data-pct-box]")!;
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
      tl.to(pct, { autoAlpha: 0, y: -12, duration: 0.4, ease: TRAVEL })
        .to(el, { autoAlpha: 0, duration: 0.5, ease: ARRIVE }, "<0.15");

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
      {/* The count fades in like the rest of the site (FadeContent's blur), on its own span so the exit tween keeps the box. */}
      <p data-pct-box className="ph-pct font-oswald tabular-nums font-bold leading-[1.482]" style={at({ l: 131, cy: 476, fs: 49.334 })}>
        <span data-pct suppressHydrationWarning className="fade-blur-in inline-block">
          0%
        </span>
      </p>
    </div>
  );
}
