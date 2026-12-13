"use client";

import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";

const C = 119; // centre of the 238 box, Figma px
const ring = (r: number, cw: boolean) =>
  cw
    ? `M ${C} ${C - r} A ${r} ${r} 0 1 1 ${C} ${C + r} A ${r} ${r} 0 1 1 ${C} ${C - r}`
    : `M ${C} ${C - r} A ${r} ${r} 0 1 0 ${C} ${C + r} A ${r} ${r} 0 1 0 ${C} ${C - r}`;

// [text, baseline radius, size, clockwise path, class that turns it, mask band]
const RINGS = [
  { text: "DESIGNER AND DEVELOPER\u00a0".repeat(2), r: 106.5, fs: 10.66, cw: true, spin: "ring-cw", band: [101, 119] },
  { text: "marn".repeat(8), r: 90, fs: 24.6, cw: false, spin: "ring-ccw", band: [62, 101] },
  { text: "MANILA, PHILIPPINES\u00a0".repeat(2), r: 52, fs: 8.2, cw: true, spin: "ring-slow", band: [46, 62] },
] as const;

/**
 * The type logo from the Final screens: three rings of type around Manila's time. The outer and inner turn
 * clockwise, the middle against them. Each ring sits under a mask circle (data-ring-mask) the loader draws.
 */
export function TypeRings({ time, style, className, still }: { time: string; style?: CSSProperties; className?: string; still?: boolean }) {
  const id = useId().replace(/:/g, "");
  const texts = useRef<(SVGTextElement | null)[]>([]);

  // Close each ring exactly. textLength does it in Chromium but Firefox ignores it on a textPath, leaving short
  // arcs; so measure the words' natural length and share the rest of the circle out as letter spacing instead.
  useLayoutEffect(() => {
    const fit = () =>
      texts.current.forEach((t, i) => {
        const path = t?.firstElementChild;
        if (!t || !path) return;
        path.removeAttribute("textLength");
        t.setAttribute("letter-spacing", "0");
        const n = RINGS[i].text.length;
        const gap = (2 * Math.PI * RINGS[i].r - t.getComputedTextLength()) / n;
        t.setAttribute("letter-spacing", gap.toFixed(3));
      });
    fit();
    document.fonts?.ready.then(fit);
  }, []);

  return (
    <svg viewBox="0 0 238 238" className={className} style={style} aria-hidden>
      <defs>
        {RINGS.map((g, i) => (
          <path key={i} id={`${id}p${i}`} d={ring(g.r, g.cw)} />
        ))}
        {RINGS.map((g, i) => (
          <mask key={i} id={`${id}m${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="238" height="238">
            <circle
              data-ring-mask
              cx={C}
              cy={C}
              r={(g.band[0] + g.band[1]) / 2}
              fill="none"
              stroke="#fff"
              strokeWidth={g.band[1] - g.band[0] + 4}
              pathLength={1}
              strokeDasharray="1 0"
              transform={`rotate(-90 ${C} ${C})`}
            />
          </mask>
        ))}
      </defs>
      {RINGS.map((g, i) => (
        <g key={i} mask={`url(#${id}m${i})`}>
          <g className={still ? "" : g.spin}>
            <text ref={(el) => void (texts.current[i] = el)} fontSize={g.fs} fontWeight={700} fill="#000" letterSpacing={i === 1 ? -1 : 0.4}>
              <textPath href={`#${id}p${i}`} textLength={2 * Math.PI * g.r - 1} lengthAdjust="spacing">
                {g.text}
              </textPath>
            </text>
          </g>
        </g>
      ))}
      <text data-ring-time x={C} y={C + 5.6} textAnchor="middle" fontSize={16.4} fontWeight={700} fill="#000" style={{ fontVariantNumeric: "tabular-nums" }}>
        {time || "00:00"}
      </text>
    </svg>
  );
}
