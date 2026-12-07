import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ProjectCircle } from "@/components/ProjectCircle";
import { NextLink } from "@/components/project/Detail";
import { Rule } from "@/components/Rule";
import type { Project } from "@/data/projects";
import { at } from "@/lib/stage";

// Outlined pills that fill with the ink on hover, so the overview's links read as buttons.
export const BTN =
  "group inline-flex items-center gap-[0.5em] rounded-full border-2 border-(--ink) px-[1.1em] py-[0.5em] font-inter font-bold leading-[1.21] whitespace-nowrap transition-[background-color,color,translate,scale] duration-300 ease-arrive hover:-translate-y-0.5 active:scale-95 hover:bg-(--ink) hover:text-(--panel) focus-visible:bg-(--ink) focus-visible:text-(--panel)";

/** One half of the circle view: a full-height stage clipped to the top or bottom half, so it can slide on its own. */
function Half({ side, p, children }: { side: "top" | "bottom"; p: Project; children: ReactNode }) {
  const edge = side === "top" ? "top-0" : "bottom-0";
  return (
    <div
      data-panel={side}
      className={`pointer-events-auto absolute inset-x-0 h-1/2 overflow-hidden ${edge}`}
      style={{ background: p.color, color: p.circleInk, "--ink": p.circleInk, "--panel": p.color } as CSSProperties}
    >
      <div className={`absolute inset-x-0 h-svh ${edge}`}>
        <Rule x1={0} x2={1440} color={p.circleInk} />
        <div data-ink className="absolute inset-0">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Frames "Project View Circle — …" (68:158 …), built as two panels and the circle so the
 * list can close them in around the growing circle and the project page can part them.
 */
export function CircleScene({ p, next }: { p: Project; next: Project }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-label={`${p.name} overview`} role="region">
      <Half side="top" p={p}>
        <Link href="/#work" data-back className={`${BTN} ph-cs-back`} style={at({ l: 45, t: 26, fs: 17.71 })}>
          <span aria-hidden className="transition-transform duration-300 ease-arrive group-hover:-translate-x-1">←</span>
          Back to work
        </Link>
        {/* Phones: the verb heads the screen, clear of the summary on short screens. */}
        <p aria-hidden className="ph-cs-verb hidden font-outfit font-black leading-[1.26] whitespace-nowrap max-md:block" style={at({ l: 38, t: 60, fs: 56 })}>
          {p.verb}
        </p>
        <h1 className="ph-cs-name font-outfit font-bold leading-none" style={at({ l: 45, cy: 454, w: 370, fs: 44 })}>
          {p.name}
        </h1>
        <p className="ph-cs-num text-right font-outfit font-bold leading-none" style={at({ r: 1395, cy: 454, w: 345, fs: 44 })}>
          {p.number}
        </p>
      </Half>
      <Half side="bottom" p={p}>
        <p className="ph-cs-sum font-inter leading-[1.4]" style={at({ l: 45, cy: 532, w: 330, fs: 20 })}>
          {p.summary}
        </p>
        <p className="ph-cs-cap text-right font-inter leading-[1.4]" style={at({ r: 1395, cy: 532, w: 330, fs: 20 })}>
          {p.numberCaption}
        </p>
        <p aria-hidden data-drift-verb className="font-outfit font-black leading-[1.26] whitespace-nowrap max-md:hidden" style={at({ l: 38, b: 838, fs: 143.24 })}>
          {p.verb}
        </p>
        <a href={p.liveUrl} target="_blank" rel="noopener" data-cursor="visit" className={`${BTN} ph-cs-live`} style={at({ r: 1395, b: 872, fs: 17.71 })}>
          Visit the site
          <span aria-hidden className="transition-transform duration-300 ease-arrive group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <a href="#details" data-readmore className={`${BTN} ph-cs-more`} style={at({ r: 1395, b: 920, fs: 17.71 })}>
          Read more
          <span aria-hidden className="transition-transform duration-300 ease-arrive group-hover:translate-y-1">↓</span>
        </a>
        <NextLink href={`/work/${next.slug}`} color={next.color} className={`${BTN} ph-cs-next`} style={at({ r: 1395, b: 968, fs: 17.71 })}>
          Next: {next.name}
          <span aria-hidden className="transition-transform duration-300 ease-arrive group-hover:translate-x-1">→</span>
        </NextLink>
      </Half>
      {/* The outer box is placed with a CSS translate; GSAP moves only the inner one. */}
      <div className="ph-cs-circle" style={at({ cx: 720, cy: 212, w: 600, h: 600 })}>
        <div data-circle className="size-full">
          {/* Leans towards the mouse; ProjectScene moves it. */}
          <div data-drift className="size-full">
            <ProjectCircle slug={p.slug} className="size-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
