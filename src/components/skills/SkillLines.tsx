"use client";

import { useEffect, useId, useRef, type RefObject } from "react";
import { FRAME, svgPoint } from "@/components/skills/frame";
import { GD_LINES } from "@/data/skillArt";
import { parsePoly, toD } from "@/lib/poly";

const LINES = GD_LINES.map(parsePoly);
const BOX = [885, 685]; // gd-lines.svg, placed at (OX, OY) in the frame
const OX = 557.5;
const OY = 169.5;
const REACH = 110; // falloff of the push, Figma px
const PUSH = 46;
const BEND = 26; // how far the lines lift over the typed word's letters
const PLUM = "#5a1b4e";
const INK = 300; // radius of the plum patch around the pointer

/** The lines to draw for a count: spread evenly through the 35, always keeping the first and last. */
export const shownLines = (count: number) =>
  new Set(Array.from({ length: count }, (_, i) => Math.round((i * (LINES.length - 1)) / Math.max(1, count - 1))));

/** How far each point of each line lifts for this word: the word is set in Outfit Bold on a hidden canvas, blurred, and read back. */
function bendFor(word: string, family: string) {
  const out = LINES.map((l) => new Float32Array(l.length / 2));
  if (!word.trim()) return out;
  const c = document.createElement("canvas");
  [c.width, c.height] = BOX;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  // Stretched to fill most of the box both ways, so the word crosses as many lines as possible.
  g.font = `700 100px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.filter = "blur(3px)";
  g.translate(BOX[0] / 2, BOX[1] / 2);
  g.scale((BOX[0] * 0.78) / g.measureText(word).width, (BOX[1] * 0.62) / 72); // 72: Outfit's cap height at 100 px
  g.fillText(word, 0, 4);
  const a = g.getImageData(0, 0, BOX[0], BOX[1]).data;
  LINES.forEach((l, j) => {
    for (let i = 0; i < l.length; i += 2) {
      const x = Math.min(BOX[0] - 1, Math.max(0, Math.round(l[i])));
      const y = Math.min(BOX[1] - 1, Math.max(0, Math.round(l[i + 1])));
      out[j][i / 2] = (a[(y * BOX[0] + x) * 4 + 3] / 255) * BEND;
    }
  });
  return out;
}

/**
 * Graphic Design, as a poster press: a typed word lifts the lines into its letterforms, the meters set how many
 * lines there are and how heavy, the pointer still pushes them about, and `saveRef` downloads the result as a PNG.
 */
export function SkillLines({
  word = "",
  count = LINES.length,
  weight = 5,
  saveRef,
}: {
  word?: string;
  count?: number;
  weight?: number;
  saveRef?: RefObject<(() => void) | null>;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const ink = useRef<SVGRadialGradientElement>(null);
  const bend = useRef(LINES.map((l) => new Float32Array(l.length / 2)));
  const settle = useRef(() => {});
  const id = useId();

  // A new word: work out its bend and redraw at rest.
  useEffect(() => {
    const t = setTimeout(() => {
      bend.current = bendFor(word.toUpperCase(), getComputedStyle(svg.current!).getPropertyValue("--ff-outfit") || "sans-serif");
      settle.current();
    }, 120);
    return () => clearTimeout(t);
  }, [word]);

  useEffect(() => {
    if (!saveRef) return;
    saveRef.current = () => {
      // The lines as drawn now, in black on white, cropped to their box.
      const pad = 60;
      const paths = [...svg.current!.querySelectorAll<SVGPathElement>("path")]
        .filter((p) => p.getAttribute("visibility") !== "hidden")
        .map((p) => `<path d="${p.getAttribute("d")}"/>`)
        .join("");
      const [w, h] = [BOX[0] + pad * 2, BOX[1] + pad * 2];
      const src = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="${-pad} ${-pad} ${w} ${h}"><rect x="${-pad}" y="${-pad}" width="${w}" height="${h}" fill="#fff"/><g fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        [c.width, c.height] = [w * 2, h * 2];
        c.getContext("2d")!.drawImage(img, 0, 0);
        const a = document.createElement("a");
        a.download = `${(word.trim() || "poster").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
        a.href = c.toDataURL("image/png");
        a.click();
      };
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
    };
    return () => void (saveRef.current = null);
  }, [saveRef, weight, word]);

  useEffect(() => {
    const el = svg.current!;
    const paths = [...el.querySelectorAll<SVGPathElement>("path")];
    const base = (j: number) => {
      const b = Float32Array.from(LINES[j]);
      const lift = bend.current[j];
      for (let i = 1; i < b.length; i += 2) b[i] -= lift[(i - 1) / 2];
      return b;
    };
    const atRest = () => paths.forEach((p, j) => p.setAttribute("d", toD(base(j))));
    settle.current = atRest;
    atRest();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => void (settle.current = () => {});

    const section = el.closest("section")!;
    const off = LINES.map((l) => new Float32Array(l.length)); // displacement per point
    const vel = LINES.map((l) => new Float32Array(l.length));
    const cur = LINES.map((l) => new Float32Array(l.length));
    let mx = 0;
    let my = 0;
    let inside = false;
    let glow = 0; // eased presence of the plum patch
    let raf = 0;

    const frame = () => {
      let energy = 0;
      glow += ((inside ? 1 : 0) - glow) * 0.08;
      const g = ink.current!;
      g.setAttribute("cx", String(mx));
      g.setAttribute("cy", String(my));
      g.setAttribute("r", String(Math.max(1, INK * glow)));
      LINES.forEach((_, j) => {
        const b = base(j);
        const o = off[j];
        const v = vel[j];
        for (let i = 0; i < b.length; i += 2) {
          let tx = 0;
          let ty = 0;
          if (inside) {
            const dx = b[i] - mx;
            const dy = b[i + 1] - my;
            const d = Math.hypot(dx, dy) || 1;
            const f = PUSH * Math.exp(-((d / REACH) ** 2));
            tx = (dx / d) * f;
            ty = (dy / d) * f;
          }
          // A damped spring toward the push, so it overshoots a little on the way back.
          v[i] = (v[i] + (tx - o[i]) * 0.16) * 0.74;
          v[i + 1] = (v[i + 1] + (ty - o[i + 1]) * 0.16) * 0.74;
          o[i] += v[i];
          o[i + 1] += v[i + 1];
          cur[j][i] = b[i] + o[i];
          cur[j][i + 1] = b[i + 1] + o[i + 1];
          energy += Math.abs(o[i]) + Math.abs(o[i + 1]) + Math.abs(v[i]) + Math.abs(v[i + 1]);
        }
        paths[j].setAttribute("d", toD(cur[j]));
      });
      if (inside || energy > 0.5 || glow > 0.01) raf = requestAnimationFrame(frame);
      else {
        atRest();
        off.forEach((o) => o.fill(0));
        vel.forEach((v) => v.fill(0));
        ink.current!.setAttribute("r", "1");
        raf = 0;
      }
    };
    const move = (e: PointerEvent) => {
      const p = svgPoint(el, e.clientX, e.clientY);
      mx = p.x - OX;
      my = p.y - OY;
      inside = true;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const leave = () => (inside = false);
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerdown", move);
    section.addEventListener("pointerleave", leave);
    section.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(raf);
      settle.current = () => {};
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerdown", move);
      section.removeEventListener("pointerleave", leave);
      section.removeEventListener("pointercancel", leave);
    };
  }, []);

  const shown = shownLines(count);
  return (
    <svg
      ref={svg}
      viewBox="0 0 1440 1024"
      preserveAspectRatio="none"
      className="pointer-events-none overflow-visible"
      style={FRAME}
      role="img"
      aria-label={`${count} nested lines${word.trim() ? ` lifted into the word ${word}` : ""}.`}
    >
      <defs>
        {/* In the lines' own box (the group's user space). */}
        <radialGradient ref={ink} id={id} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
          <stop offset={0} stopColor={PLUM} />
          <stop offset={0.5} stopColor={PLUM} />
          <stop offset={1} stopColor="black" />
        </radialGradient>
      </defs>
      <g transform={`translate(${OX} ${OY})`} stroke={`url(#${id})`} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {GD_LINES.map((d, j) => (
          <path key={j} d={d} visibility={shown.has(j) ? "visible" : "hidden"} />
        ))}
      </g>
    </svg>
  );
}
