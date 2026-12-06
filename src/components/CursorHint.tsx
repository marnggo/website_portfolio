"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { ARRIVE } from "@/lib/ease";

/**
 * A label that trails the mouse and says what the thing under it does. Mark an element with
 * data-cursor="verb"; everything else gets a dot.
 */
export function CursorHint() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = root.current!;
    const pill = el.firstElementChild as HTMLElement;
    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: ARRIVE });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: ARRIVE });
    let current: string | null | undefined; // undefined: nothing shown yet
    let placed = false;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!placed) gsap.set(el, { x: e.clientX, y: e.clientY });
      placed = true;
      xTo(e.clientX);
      yTo(e.clientY);
      // The nearest marked element wins, so a button inside a labelled panel shows as a button.
      const hit = (e.target as Element).closest?.("[data-cursor], a, button");
      const next = hit ? (hit.getAttribute("data-cursor") ?? "") : null;
      if (next === current) return;
      current = next;
      if (next) pill.textContent = next;
      el.dataset.state = next ? "label" : "dot";
    };
    const out = () => {
      current = undefined;
      el.dataset.state = "off";
    };

    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", out);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
    };
  }, []);

  return (
    <div ref={root} aria-hidden data-state="off" className="cursor-hint">
      <span />
    </div>
  );
}
