import type { CSSProperties } from "react";
import { u } from "@/lib/stage";

/**
 * A 1440 x 1024 box kept against the right edge and centred on the line, like the skill art.
 * An SVG with viewBox "0 0 1440 1024" inside it draws in Figma frame coordinates.
 */
export const FRAME: CSSProperties = {
  position: "absolute",
  left: `calc(100% - ${u(1440)})`,
  top: `calc(50% - ${u(512)})`,
  width: u(1440),
  height: u(1024),
};

/** Pointer position in the SVG's own coordinates. */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const m = svg.getScreenCTM()!.inverse();
  return new DOMPoint(clientX, clientY).matrixTransform(m);
}
