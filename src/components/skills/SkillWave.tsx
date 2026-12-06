"use client";

import { useEffect, useRef } from "react";
import { u } from "@/lib/stage";

const W = 880; // the wave's run along the horizon, Figma px, kept against the right edge
const H = 260;
const MID = H / 2;
const DRIFT = 30; // px per second the crests travel
const grow = (x: number) => {
  const t = Math.min(1, Math.max(0, (x / W - 0.08) / 0.7));
  return t * t * (3 - 2 * t);
};

/** Skill Sets: a sine on the horizon, flat at its left end and growing to the right; the meters set its wavelength and amplitude. */
export function SkillWave({ length, amp, y }: { length: number; amp: number; y: number }) {
  const path = useRef<SVGPathElement>(null);
  const params = useRef({ length, amp });
  const redraw = useRef(() => {});

  useEffect(() => {
    params.current = { length, amp };
    redraw.current();
  }, [length, amp]);

  useEffect(() => {
    const el = path.current!;
    let phase = 0;
    const draw = () => {
      const { length, amp } = params.current;
      let d = "";
      for (let x = 0; x <= W; x += 4) d += `${x ? "L" : "M"}${x} ${(MID - Math.sin(((x - phase) / length) * 2 * Math.PI) * amp * grow(x)).toFixed(1)}`;
      el.setAttribute("d", d);
    };
    redraw.current = draw;
    draw();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      phase += (Math.min(now - last, 50) / 1000) * DRIFT;
      last = now;
      draw();
      raf = requestAnimationFrame(frame);
    };
    // Drift only while it is on screen.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    });
    io.observe(el.ownerSVGElement!);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      redraw.current = () => {};
    };
  }, []);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden
      className="pointer-events-none absolute overflow-visible"
      style={{ left: `calc(100% - ${u(W)})`, top: u(y - MID), width: u(W), height: u(H) }}
    >
      <path ref={path} stroke="black" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
