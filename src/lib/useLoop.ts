"use client";

import { createContext, useContext, useEffectEvent, useLayoutEffect, type RefObject } from "react";

/** Inside a true provider, loops hold their current frame (and their clock) until it turns false. */
export const LoopPaused = createContext(false);

/**
 * Calls frame(t) every animation frame with t = seconds of play, only while el is on screen.
 * Never runs under reduced motion, so the element keeps its first (Figma) frame.
 */
export function useLoop(el: RefObject<Element | null>, frame: (t: number) => void) {
  const paused = useContext(LoopPaused);
  const tick = useEffectEvent((dt: number, t: { v: number }) => {
    if (paused) return;
    t.v += dt;
    frame(t.v);
  });

  // A layout effect: its cleanup runs in the same commit that clears the refs, so no frame sees them null.
  useLayoutEffect(() => {
    if (!el.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t = { v: 0 };
    let last = 0;
    let first = true;
    const loop = (now: number) => {
      tick(first ? 0 : Math.min(now - last, 100) / 1000, t); // no jump after a stall
      first = false;
      last = now;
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
