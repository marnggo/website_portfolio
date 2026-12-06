"use client";

import { useEffectEvent, useLayoutEffect, type RefObject } from "react";

/**
 * Calls frame(t) every animation frame with t = seconds of play, only while el is on screen.
 * Never runs under reduced motion, so the element keeps its first (Figma) frame.
 */
export function useLoop(el: RefObject<Element | null>, frame: (t: number) => void) {
  const tick = useEffectEvent(frame);

  // A layout effect: its cleanup runs in the same commit that clears the refs, so no frame sees them null.
  useLayoutEffect(() => {
    if (!el.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let t = 0;
    let last = 0;
    const loop = (now: number) => {
      t += Math.min(now - last, 100) / 1000; // no jump after a stall
      last = now;
      tick(t);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    });
    io.observe(el.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [el]);
}

/** 1 → 0 → 1 over one period (cosine), so a loop starts and ends on its first frame. */
export const wave = (t: number, period: number) => 0.5 + 0.5 * Math.cos((2 * Math.PI * t) / period);
