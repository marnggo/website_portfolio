"use client";

import { useEffect, useRef, useState } from "react";
import { FRAME } from "@/components/skills/frame";
import { BRANCH_D } from "@/data/skillArt";
import { at } from "@/lib/stage";
import { useLoop } from "@/lib/useLoop";

// [path id, top, height, label, label top, opacity]
const BRANCHES: [string, number, number, string, number, number][] = [
  ["fc14e", 151, 362, "wireframe", 127, 0.22],
  ["f109d", 241, 272, "landing page", 217, 0.3],
  ["fee9e", 331, 182, "chatbot", 307, 0.38],
  ["62492", 421, 92, "prototype", 397, 0.5],
  ["30797", 511, 92, "deck", 577, 0.46],
  ["f0c45", 511, 182, "agent", 667, 0.36],
  ["cd3d2", 511, 272, "poster", 757, 0.28],
  ["63db6", 511, 362, "mess", 847, 0.2],
];
const CYCLE = 1.5; // seconds per output
const TRAVEL = 0.8; // seconds for the pulse to cross a branch
const PULSE = 0.14; // pulse length, as a share of the branch
const RED = "#c8321f";

/**
 * AI Engineering, as a playground: a pulse runs from the idea along each branch in turn and lights its output.
 * Click an output to put a pause on it; the run stops there until that output is clicked again. The idea is typed in.
 */
export function SkillBranches({ idea = "IDEA" }: { idea?: string }) {
  const root = useRef<SVGSVGElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState<boolean[]>(() => BRANCHES.map(() => false));
  const [holding, setHolding] = useState(-1); // the output the run is waiting at
  const run = useRef({ clock: 0, last: 0, released: -1, paused, holding: -1 });
  useEffect(() => void (run.current.paused = paused), [paused]);

  const toggle = (i: number) => {
    const r = run.current;
    if (i === r.holding) {
      // Let this one through: the run carries on from here.
      r.released = Math.floor(r.clock / CYCLE);
      r.holding = -1;
      setHolding(-1);
      return;
    }
    setPaused((p) => p.map((v, k) => (k === i ? !v : v)));
  };

  useLoop(root, (t) => {
    const r = run.current;
    const dt = Math.max(0, t - r.last);
    r.last = t;
    const k = Math.floor(r.clock / CYCLE);
    const b = k % BRANCHES.length;
    const local = r.clock - k * CYCLE;
    // Waiting at a paused output: time stands still at the end of its branch.
    const wait = r.paused[b] && local >= TRAVEL && r.released !== k;
    if (wait !== (r.holding === b)) {
      r.holding = wait ? b : -1;
      setHolding(r.holding);
    }
    if (!wait) r.clock += dt;

    const prev = (b + BRANCHES.length - 1) % BRANCHES.length;
    const p = Math.min(1, local / TRAVEL);
    const arrived = local >= TRAVEL;
    const lit = (i: number) =>
      i === b ? (arrived ? Math.min(1, (local - TRAVEL) / 0.15) : 0) : i === prev && k > 0 ? (arrived ? Math.max(0, 1 - (local - TRAVEL) / 0.3) : 1) : 0;

    const paths = root.current!.querySelectorAll<SVGPathElement>("[data-branch]");
    const pulses = root.current!.querySelectorAll<SVGPathElement>("[data-pulse]");
    const names = labels.current!.querySelectorAll<HTMLElement>("[data-label]");
    BRANCHES.forEach(([, , , , , o], i) => {
      const l = lit(i);
      paths[i].setAttribute("stroke-opacity", String(r.paused[i] ? 1 : o + (1 - o) * l));
      names[i].style.opacity = String(r.paused[i] ? 1 : o + (1 - o) * l);
      pulses[i].style.strokeDashoffset = String(i === b ? PULSE - p * (1 + PULSE) : PULSE);
    });
  });

  const fs = Math.min(72, 700 / Math.max(4, idea.length)); // long ideas shrink so they stay on screen
  return (
    <>
      <svg ref={root} viewBox="0 0 1440 1024" preserveAspectRatio="none" className="pointer-events-none overflow-visible" style={FRAME} aria-hidden>
        {BRANCHES.map(([id, top, , , , o], i) => (
          <g key={id} transform={`translate(619 ${top})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path data-branch d={BRANCH_D[id]} stroke={paused[i] ? RED : "black"} strokeWidth={2} strokeOpacity={o} />
            {/* A short dash that travels the branch from the source. */}
            <path data-pulse d={BRANCH_D[id]} stroke="black" strokeWidth={6} pathLength={1} strokeDasharray={`${PULSE} 2`} style={{ strokeDashoffset: PULSE }} />
          </g>
        ))}
        {/* "Chosen path" into the idea (ai-1671e.svg, 346 x 6). */}
        <path d="M620 512H960" stroke="black" strokeWidth={6} strokeLinecap="round" />
      </svg>
      {/* White behind the idea, so a long one sits over the horizon instead of being struck through by it. */}
      <p className="bg-white font-outfit font-bold leading-[1.26] whitespace-nowrap" style={{ ...at({ lr: 984, cy: 512 - (fs * 1.26) / 2 }), fontSize: `calc(var(--u) * ${fs})`, paddingRight: "0.25em" }}>
        {idea || "IDEA"}
      </p>
      <div ref={labels} role="group" aria-label={`Outputs of ${idea || "the idea"}. Press one to pause the run there.`}>
        {BRANCHES.map(([id, , , label, lt, o], i) => (
          <button
            key={id}
            type="button"
            data-label
            aria-pressed={paused[i]}
            data-cursor={holding === i ? "continue" : paused[i] ? "unpause" : "pause"}
            onClick={() => toggle(i)}
            className={`font-outfit font-bold leading-[1.26] whitespace-nowrap ${holding === i ? "underline decoration-2 underline-offset-8" : ""}`}
            style={{ ...at({ lr: 984, cy: lt, fs: 40 }), opacity: o, color: paused[i] ? RED : undefined }}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
