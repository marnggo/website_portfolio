"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type RefObject } from "react";
import { u } from "@/lib/stage";
import { ARRIVE } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

/**
 * The footer's letters feel the mouse from anywhere in the footer: "lift" raises the ones near it,
 * "repel" shoves them away; both spring back. A click plays `poke`.
 */
export function useGlyphField(root: RefObject<HTMLElement | null>, mode: "lift" | "repel", poke: (el: HTMLElement, glyphs: HTMLElement[]) => gsap.core.Timeline) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const area = el.closest<HTMLElement>("footer, header") ?? el;
        const glyphs = gsap.utils.toArray<HTMLElement>("[data-glyph]", el);
        let busy = false;

        const move = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || busy) return;
          // Offsets ignore transforms, so a glyph's own movement never feeds back into where it is.
          const box = (glyphs[0].offsetParent as HTMLElement).getBoundingClientRect();
          const reach = el.offsetHeight * 0.8;
          for (const g of glyphs) {
            const dx = box.left + g.offsetLeft + g.offsetWidth / 2 - e.clientX;
            const dy = box.top + g.offsetTop + g.offsetHeight / 2 - e.clientY;
            const d = Math.hypot(dx, dy) || 1;
            const f = Math.max(0, 1 - d / reach) ** 2;
            const h = g.offsetHeight;
            const to =
              mode === "lift"
                ? { x: 0, y: -f * h * 0.4, rotation: (-dx / d) * f * 12 }
                : { x: (dx / d) * f * h * 0.4, y: (dy / d) * f * h * 0.4, rotation: (dx / d) * f * 16 };
            gsap.to(g, { ...to, duration: 0.5, ease: ARRIVE, overwrite: "auto" });
          }
        };
        const leave = () => {
          if (!busy) gsap.to(glyphs, { x: 0, y: 0, rotation: 0, duration: 1.2, ease: ARRIVE, overwrite: "auto" });
        };
        const click = () => {
          if (busy) return;
          busy = true;
          gsap.killTweensOf(glyphs);
          gsap.set(glyphs, { x: 0, y: 0, rotation: 0 });
          poke(el, glyphs).eventCallback("onComplete", () => void (busy = false));
        };

        area.addEventListener("pointermove", move);
        area.addEventListener("pointerleave", leave);
        el.addEventListener("click", click);
        return () => {
          area.removeEventListener("pointermove", move);
          area.removeEventListener("pointerleave", leave);
          el.removeEventListener("click", click);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );
}

export const letters = (word: string) =>
  // A space stays a plain space, so long names can still wrap on a phone.
  [...word].map((c, i) =>
    c === " " ? (
      " "
    ) : (
      <span key={i} data-glyph className="inline-block">
        {c}
      </span>
    ),
  );

/** "LET’S CONNECT": a click makes the letters jump and pops the contact dots one after another. */
export function ConnectTitle() {
  const root = useRef<HTMLHeadingElement>(null);
  useGlyphField(root, "lift", (_, glyphs) =>
    gsap
      .timeline()
      .to(glyphs, { y: (_i, g: HTMLElement) => -g.offsetHeight * 0.35, duration: 0.22, ease: ARRIVE, stagger: 0.03 })
      .to(glyphs, { y: 0, duration: 0.9, ease: ARRIVE, stagger: 0.03 }, 0.22)
      .to("#contact [data-dot]", { scale: 1.9, duration: 0.2, ease: ARRIVE, stagger: 0.15 }, 0.3)
      .to("#contact [data-dot]", { scale: 1, duration: 0.8, ease: ARRIVE, stagger: 0.15 }, 0.5),
  );
  return (
    <h2 ref={root} data-cursor="say hi" aria-label="Let’s connect" className="font-outfit font-bold leading-[1.26] whitespace-nowrap select-none">
      <span aria-hidden>
        {letters("LET’S")}
        <br />
        {letters("CONNECT")}
      </span>
    </h2>
  );
}

/** The footer's {MARN}: a click throws the braces out and slams them shut again. */
export function FooterMark() {
  const root = useRef<HTMLParagraphElement>(null);
  useGlyphField(root, "repel", (el, glyphs) => {
    const [open, close] = gsap.utils.toArray<HTMLElement>("[data-brace]", el);
    const inner = glyphs.filter((g) => !g.hasAttribute("data-brace"));
    return gsap
      .timeline()
      .to(open, { xPercent: -90, rotation: -20, duration: 0.25, ease: "power2.out" })
      .to(close, { xPercent: 90, rotation: 20, duration: 0.25, ease: "power2.out" }, 0)
      .to(inner, { scaleY: 1.12, duration: 0.25, ease: "power2.out", transformOrigin: "50% 100%" }, 0)
      .to([open, close], { xPercent: 0, rotation: 0, duration: 0.3, ease: "power4.in" })
      .to(inner, { scaleX: 1.1, scaleY: 0.82, duration: 0.08, ease: "power2.in" }, "<0.22")
      .to(inner, { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1, 0.3)" })
      .fromTo(el, { x: -14 }, { x: 0, duration: 0.7, ease: "elastic.out(1.4, 0.18)" }, "<");
  });
  return (
    <p ref={root} data-cursor="poke" aria-label="{MARN}" className="whitespace-nowrap font-outfit font-bold leading-[1.26] select-none">
      <span aria-hidden>
        <span data-glyph data-brace className="inline-block" style={{ fontSize: u(300) }}>
          {"{"}
        </span>
        <span data-letters style={{ fontSize: u(233.609) }}>{letters("MARN")}</span>
        <span data-glyph data-brace className="inline-block" style={{ fontSize: u(300) }}>
          {"}"}
        </span>
      </span>
    </p>
  );
}
