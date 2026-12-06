"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { introDone } from "@/lib/intro";

/**
 * React Bits "Fade Content": fades (and optionally un-blurs) its children in the first time they scroll into view.
 * `afterIntro` waits for the loader to hand over, so the hero does not fade in behind it.
 */
export function FadeContent({
  children,
  blur = false,
  duration = 1000,
  easing = "var(--ease-arrive)",
  delay = 0,
  threshold = 0.1,
  initialOpacity = 0,
  afterIntro = false,
  className,
  style,
}: {
  children: ReactNode;
  blur?: boolean;
  duration?: number;
  easing?: string;
  delay?: number;
  threshold?: number;
  initialOpacity?: number;
  afterIntro?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current!;
    let live = true;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        timer = window.setTimeout(() => setInView(true), delay);
      },
      { threshold },
    );
    (afterIntro ? introDone : Promise.resolve()).then(() => live && io.observe(el));
    return () => {
      live = false;
      io.disconnect();
      clearTimeout(timer);
    };
  }, [delay, threshold, afterIntro]);

  return (
    <div
      ref={ref}
      data-fade
      className={className}
      style={{
        ...style,
        opacity: inView ? 1 : initialOpacity,
        filter: blur && !inView ? "blur(10px)" : undefined,
        transition: `opacity ${duration}ms ${easing}, filter ${duration}ms ${easing}`,
      }}
    >
      {children}
    </div>
  );
}
