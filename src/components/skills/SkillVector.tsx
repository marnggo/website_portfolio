"use client";

import gsap from "gsap";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { FRAME, svgPoint } from "@/components/skills/frame";
import { ARRIVE } from "@/lib/ease";

const BLUE = "#2f4bd8";
const BLUE_RGB = [47, 75, 216];
const R = 260;
const STEPS = 60; // drawn pieces per curve segment
type Pt = [number, number];
// Anchor, handle in, handle out: the Figma circle (centre 1040, 512; r 260), clockwise from the top.
type Node = { a: Pt; i: Pt; o: Pt };
const START: Node[] = [
  { a: [1040, 252], i: [896, 252], o: [1184, 252] },
  { a: [1300, 512], i: [1300, 368], o: [1300, 656] },
  { a: [1040, 772], i: [1184, 772], o: [896, 772] },
  { a: [780, 512], i: [780, 656], o: [780, 368] },
];
const NAMES = ["Top", "Right", "Bottom", "Left"];
const clone = (n: Node[]) => n.map(({ a, i, o }) => ({ a: [...a] as Pt, i: [...i] as Pt, o: [...o] as Pt }));
const pathOf = (n: Node[]) =>
  `M${n[0].a}` + n.map((cur, k) => ` C${cur.o} ${n[(k + 1) % 4].i} ${n[(k + 1) % 4].a}`).join("") + "Z";

/**
 * The outline as short pieces, each coloured by how sharply the line bends there:
 * the untouched circle (curvature 1/R) stays black, tighter bends go deeper blue.
 */
function bentPieces(n: Node[]) {
  const out: { x1: number; y1: number; x2: number; y2: number; c: string }[] = [];
  n.forEach((cur, k) => {
    const next = n[(k + 1) % 4];
    const [p0, p1, p2, p3] = [cur.a, cur.o, next.i, next.a];
    const at = (t: number, j: 0 | 1) => {
      const s = 1 - t;
      return s * s * s * p0[j] + 3 * s * s * t * p1[j] + 3 * s * t * t * p2[j] + t * t * t * p3[j];
    };
    const d1 = (t: number, j: 0 | 1) => 3 * (1 - t) ** 2 * (p1[j] - p0[j]) + 6 * (1 - t) * t * (p2[j] - p1[j]) + 3 * t * t * (p3[j] - p2[j]);
    const d2 = (t: number, j: 0 | 1) => 6 * (1 - t) * (p2[j] - 2 * p1[j] + p0[j]) + 6 * t * (p3[j] - 2 * p2[j] + p1[j]);
    for (let s = 0; s < STEPS; s++) {
      const t0 = s / STEPS;
      const t1 = (s + 1) / STEPS;
      const tm = (t0 + t1) / 2;
      const vx = d1(tm, 0);
      const vy = d1(tm, 1);
      const bend = Math.abs(vx * d2(tm, 1) - vy * d2(tm, 0)) / Math.max(1e-6, Math.hypot(vx, vy) ** 3);
      const m = Math.min(1, Math.max(0, (bend * R - 1.15) / 2));
      out.push({ x1: at(t0, 0), y1: at(t0, 1), x2: at(t1, 0), y2: at(t1, 1), c: `rgb(${BLUE_RGB.map((v) => Math.round(v * m))})` });
    }
  });
  return out;
}

/** Design Engineering: the circle is an editable vector that goes blue where you bend it. Drag anchors and handles; double-click (or Escape) resets. */
export function SkillVector({ resetRef }: { resetRef?: RefObject<(() => void) | null> }) {
  const svg = useRef<SVGSVGElement>(null);
  const [nodes, setNodes] = useState(() => clone(START));
  const grab = useRef<{ k: number; part: "a" | "i" | "o"; from: Pt; start: Node } | null>(null);

  const reset = () => {
    const from = clone(nodes);
    const p = { t: 0 };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(p, {
      t: 1,
      duration: reduced ? 0 : 0.7,
      ease: ARRIVE,
      onUpdate: () => {
        const mix = (x: Pt, y: Pt): Pt => [x[0] + (y[0] - x[0]) * p.t, x[1] + (y[1] - x[1]) * p.t];
        setNodes(from.map((n, k) => ({ a: mix(n.a, START[k].a), i: mix(n.i, START[k].i), o: mix(n.o, START[k].o) })));
      },
    });
  };

  useEffect(() => {
    if (!resetRef) return;
    resetRef.current = reset;
    return () => void (resetRef.current = null);
  });

  const down = (e: PointerEvent, k: number, part: "a" | "i" | "o") => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svg.current!, e.clientX, e.clientY);
    grab.current = { k, part, from: [p.x, p.y], start: clone(nodes)[k] };
  };
  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const p = svgPoint(svg.current!, e.clientX, e.clientY);
    const dx = p.x - g.from[0];
    const dy = p.y - g.from[1];
    setNodes((ns) =>
      ns.map((n, k) => {
        if (k !== g.k) return n;
        const s = g.start;
        const sh = (q: Pt): Pt => [q[0] + dx, q[1] + dy];
        // An anchor carries its handles; a handle mirrors its partner so the curve stays smooth.
        if (g.part === "a") return { a: sh(s.a), i: sh(s.i), o: sh(s.o) };
        const moved = sh(s[g.part]);
        const mirror: Pt = [2 * s.a[0] - moved[0], 2 * s.a[1] - moved[1]];
        return g.part === "i" ? { a: s.a, i: moved, o: mirror } : { a: s.a, i: mirror, o: moved };
      }),
    );
  };
  const up = () => (grab.current = null);

  const key = (e: KeyboardEvent, k: number) => {
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (e.key === "Escape") return reset();
    if (!d) return;
    e.preventDefault();
    setNodes((ns) =>
      ns.map((n, j) => (j !== k ? n : { a: [n.a[0] + d[0], n.a[1] + d[1]], i: [n.i[0] + d[0], n.i[1] + d[1]], o: [n.o[0] + d[0], n.o[1] + d[1]] })),
    );
  };

  return (
    <svg
      ref={svg}
      viewBox="0 0 1440 1024"
      preserveAspectRatio="none"
      className="pointer-events-none overflow-visible select-none"
      style={FRAME}
      role="group"
      data-cursor="drag"
      aria-label="Editable vector circle. Drag the square anchors and round handles; double-click or press Escape to reset."
      onDoubleClick={reset}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {/* Invisible, kept as the outline's hit area. */}
      <path d={pathOf(nodes)} stroke="transparent" strokeWidth={6} fill="none" className="pointer-events-auto" />
      <g strokeWidth={6} strokeLinecap="round">
        {bentPieces(nodes).map((l, j) => (
          <line key={j} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.c} />
        ))}
      </g>
      {nodes.map((n, k) => (
        <g key={k}>
          <polyline points={`${n.i} ${n.a} ${n.o}`} stroke={BLUE} strokeWidth={2} fill="none" />
          {(["i", "o"] as const).map((part) => (
            <circle
              key={part}
              cx={n[part][0]}
              cy={n[part][1]}
              r={9}
              fill={BLUE}
              className="pointer-events-auto cursor-grab touch-none"
              onPointerDown={(e) => down(e, k, part)}
            />
          ))}
          <rect
            x={n.a[0] - 9.5}
            y={n.a[1] - 9.5}
            width={19}
            height={19}
            fill="white"
            stroke={BLUE}
            strokeWidth={3}
            tabIndex={0}
            role="button"
            aria-label={`${NAMES[k]} anchor. Arrow keys move it.`}
            className="pointer-events-auto cursor-grab touch-none outline-none focus-visible:stroke-black"
            onPointerDown={(e) => down(e, k, "a")}
            onKeyDown={(e) => key(e, k)}
          />
        </g>
      ))}
    </svg>
  );
}
