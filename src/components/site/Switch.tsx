"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { usePathname } from "next/navigation";
import { useRef, useState, type MouseEvent } from "react";
import { TLink } from "@/components/site/Transition";
import { reduced } from "@/lib/site";

const LEAN = (-18 * Math.PI) / 180;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The home page's ring, small: closed at 0, coming open at 0.3 (under the pointer), a line at 1. */
function glyph(k: number) {
  const gap = Math.min(1, k / 0.3);
  let d = "";
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const t = Math.PI * (0.5 + 0.12 * gap + (2 - 0.38 * gap) * u);
    const x = 13 * Math.cos(t);
    const y = 4.6 * Math.sin(t);
    d += `${i ? "L" : "M"}${mix(15 + x * Math.cos(LEAN) - y * Math.sin(LEAN), 1 + 28 * u, k).toFixed(2)} ${mix(8 + x * Math.sin(LEAN) + y * Math.cos(LEAN), 8, k).toFixed(2)}`;
  }
  return d;
}

const plain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * The quiet pair of words that changes the site from Design to Automation and back. They are plain links; `cross` lets
 * a page take the click and play its own way over, starting at the glyph (it returns false when it can't, and the link wipes as usual).
 */
export function Switch({ on, cross, onNavigate }: { on: boolean; cross?: (from: Element) => boolean; onNavigate?: () => void }) {
  const [near, setNear] = useState(false);
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const k = useRef(on ? 1 : 0);
  const page = usePathname();

  useGSAP(
    () => {
      const to = on ? (near ? 0.7 : 1) : near ? 0.3 : 0;
      const draw = () => {
        path.current!.setAttribute("d", glyph(k.current));
        dot.current!.setAttribute("cy", mix(12.4, 8, k.current).toFixed(2));
        dot.current!.setAttribute("r", mix(2.6, 3.4, k.current).toFixed(2));
      };
      gsap.to(k, { current: to, duration: reduced() ? 0 : 0.6, ease: "expo.out", onUpdate: draw });
    },
    { dependencies: [on, near] },
  );

  const link = (href: string, label: string, here: boolean) => (
    <TLink
      href={href}
      label={label === "Design" ? "Work" : label}
      aria-current={here || undefined}
      className={`u-draw ${here ? "font-bold" : "t-grey"}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setNear(!here)}
      onPointerLeave={() => setNear(false)}
      onFocus={() => setNear(!here)}
      onBlur={() => setNear(false)}
      onClick={(e) => {
        if (href === page) return e.preventDefault();
        onNavigate?.();
        if (plain(e) && cross?.(path.current!.ownerSVGElement!)) e.preventDefault();
      }}
    >
      <span className="mask">
        <span data-rise>{label}</span>
      </span>
    </TLink>
  );

  return (
    <nav aria-label="Side of the site" className="switch flex items-center">
      <svg viewBox="0 0 30 16" aria-hidden className="mr-[0.8em] h-[1.24em] w-auto overflow-visible" fill="none">
        <path ref={path} d={glyph(on ? 1 : 0)} stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
        <circle ref={dot} cx={15} cy={on ? 8 : 12.4} r={on ? 3.4 : 2.6} fill="currentColor" />
      </svg>
      <span className="flex gap-[0.5em]">
        {link("/", "Design", !on)}
        {link("/automation", "Automation", on)}
      </span>
    </nav>
  );
}
