"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";
import { setLenis } from "@/lib/scrollTarget";

gsap.registerPlugin(ScrollTrigger);

/**
 * Weighted scrolling for wheel and trackpad: Lenis, ticked by GSAP so pins and sideways pans move
 * in step with it. Touch keeps native momentum, reduced motion keeps native scroll, and it pauses
 * whenever <html> has overflow hidden (the loader).
 */
export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoToggle: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0); // a frame drop must not make the scroll jump
    setLenis(lenis);
    return () => {
      setLenis(null);
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);
  return null;
}
