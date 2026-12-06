"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { ARRIVE } from "@/lib/ease";

/** A hairline along the top that fills as the page is scrolled; the pans are driven by scrolling too, so it counts them. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const to = gsap.quickTo(bar.current, "scaleX", { duration: reduced ? 0 : 0.35, ease: ARRIVE });
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      to(max > 0 ? scrollY / max : 0);
    };
    const onScroll = () => void (raf ||= requestAnimationFrame(update));
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  return <div ref={bar} aria-hidden className="scroll-progress" />;
}
