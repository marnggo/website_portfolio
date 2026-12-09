"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { finishIntro } from "@/lib/intro";
import { u } from "@/lib/stage";
import { ARRIVE, TRAVEL } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

// Module state survives client-side navigation, so "Back to work" does not replay the loader.
let played = false;
let playing = false;
/** True while the loader is on screen; its line is the hero's horizon, so the hero must not draw its own in. */
export const loaderPlaying = () => playing;

/** The loader only plays when the visit starts on "/", not when coming back from a project. */
function landedOnHome() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return new URL(nav?.name ?? location.href).pathname === "/";
}

/**
 * The loader is the hero's first frame: its horizon draws across as the page loads, the count riding the tip
 * (lib/loadProgress moves both). At 100% the count goes and the white lifts, leaving the hero's own line in place.
 */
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

      playing = true;
      const html = document.documentElement;
      html.style.overflow = "hidden";
      const el = root.current!;
      const pct = el.querySelector<HTMLElement>("[data-pct-box]")!;
      // The count itself runs from <head> (lib/loadProgress), so it is honest from the first frame; this plays the hand-off.
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          played = true;
          playing = false;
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
        playing = false;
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
      <div data-bar suppressHydrationWarning className="absolute inset-x-0 h-px origin-left bg-black" style={{ top: "50%", scale: "0 1" }} />
      <p
        data-pct-box
        suppressHydrationWarning
        className="ph-pct absolute font-inter tabular-nums leading-none"
        style={{ top: "50%", left: u(10), fontSize: u(14), translate: `0 calc(-100% - ${u(8)})` }}
      >
        <span data-pct suppressHydrationWarning className="fade-blur-in inline-block">
          0
        </span>
      </p>
    </div>
  );
}
