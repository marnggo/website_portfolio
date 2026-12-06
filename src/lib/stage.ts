import type { CSSProperties } from "react";

/** Figma px -> CSS length, scaled by --u (1 at a 1440 x 1024 viewport). */
export const u = (n: number) => `calc(var(--u) * ${n})`;

type Place = {
  /** left edge, from the left */
  l?: number;
  /** right edge x, kept that far from the right */
  r?: number;
  /** left edge, kept that far from the right (for art on the right half) */
  lr?: number;
  /** horizontal centre x, kept relative to the viewport centre */
  cx?: number;
  /** top edge, from the top */
  t?: number;
  /** top edge, kept relative to the centre line (y = 512) */
  cy?: number;
  /** top edge, kept relative to the bottom (y = 1024) */
  b?: number;
  w?: number;
  h?: number;
  fs?: number;
};

/** x in Figma px, kept relative to the left edge, the centre or the right edge. */
export function xAt(x: number, anchor: "l" | "c" | "r") {
  if (anchor === "l") return u(x);
  if (anchor === "c") return `calc(50% + ${u(x - 720)})`;
  return `calc(100% - ${u(1440 - x)})`;
}

/** Absolute position for a node from its Figma frame coordinates. */
export function at(p: Place): CSSProperties {
  const s: CSSProperties = { position: "absolute" };
  if (p.l !== undefined) s.left = u(p.l);
  if (p.r !== undefined) s.right = u(1440 - p.r);
  if (p.lr !== undefined) s.left = `calc(100% - ${u(1440 - p.lr)})`;
  if (p.cx !== undefined) {
    s.left = `calc(50% + ${u(p.cx - 720)})`;
    s.translate = "-50% 0";
  }
  if (p.t !== undefined) s.top = u(p.t);
  if (p.cy !== undefined) s.top = `calc(50% + ${u(p.cy - 512)})`;
  if (p.b !== undefined) s.top = `calc(100% - ${u(1024 - p.b)})`;
  if (p.w !== undefined) s.width = u(p.w);
  if (p.h !== undefined) s.height = u(p.h);
  if (p.fs !== undefined) s.fontSize = u(p.fs);
  return s;
}
