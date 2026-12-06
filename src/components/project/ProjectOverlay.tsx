"use client";

import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { CircleScene } from "@/components/project/CircleScene";
import { getProject, nextProject } from "@/data/projects";
import { ARRIVE, TRAVEL } from "@/lib/ease";

gsap.registerPlugin(Flip);

/**
 * The list's way into and out of a project: the mini circle grows into the big circle (Flip) while
 * the two project-coloured panels close in; "close" plays it backwards into the mini circle.
 */
export function ProjectOverlay({
  slug,
  mode,
  mini,
  onDone,
}: {
  slug: string;
  mode: "open" | "close";
  mini: RefObject<HTMLElement | null>;
  onDone: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const done = useEffectEvent(onDone);

  // A plain layout effect (not useGSAP) so the lint rules see where the effect event is called.
  useLayoutEffect(() => {
    const m = mini.current!;
    const ctx = gsap.context(() => {
      const circle = root.current!.querySelector<HTMLElement>("[data-circle]")!;
      // The overlay's circle stands in for the mini one while it moves.
      gsap.set(m, { autoAlpha: 0 });
      // GSAP runs callbacks inside this context, so anything onDone starts (the list's drift) would die
      // with it when the overlay unmounts and reverts: hand over outside the context.
      const finish = () => ctx.ignore(() => done());
      const tl = gsap.timeline({ onComplete: () => mode === "open" && finish() });
      if (mode === "open") {
        Flip.fit(circle, m, { scale: true });
        tl.to(
          circle,
          {
            x: 0,
            y: 0,
            scaleX: 1,
            scaleY: 1,
            duration: 0.7,
            ease: TRAVEL,
          },
          0,
        )
          .from('[data-panel="top"]', { yPercent: -100, duration: 0.6, ease: ARRIVE }, 0.1)
          .from('[data-panel="bottom"]', { yPercent: 100, duration: 0.6, ease: ARRIVE }, 0.1);
      } else {
        tl.to('[data-panel="top"]', { yPercent: -100, duration: 0.6, ease: TRAVEL }, 0)
          .to('[data-panel="bottom"]', { yPercent: 100, duration: 0.6, ease: TRAVEL }, 0)
          // Measured a moment in, once the list has scrolled into place under the cover.
          // Re-aimed every frame at where the mini circle is now: the list may still be panning into place,
          // and a target measured once would send the circle off to the right.
          .to(
            { k: 0 },
            {
              k: 1,
              duration: 0.75,
              ease: TRAVEL,
              onUpdate() {
                const k = this.targets()[0].k as number;
                gsap.set(circle, { x: 0, y: 0, scaleX: 1, scaleY: 1 });
                const to = Flip.fit(circle, m, { scale: true, getVars: true }) as { x: number; y: number; scaleX: number; scaleY: number };
                gsap.set(circle, { x: to.x * k, y: to.y * k, scaleX: 1 + (to.scaleX - 1) * k, scaleY: 1 + (to.scaleY - 1) * k });
              },
              onComplete: () => {
                gsap.set(m, { autoAlpha: 1 });
                finish();
              },
            },
            0.05,
          );
      }
    }, root);
    return () => {
      ctx.revert();
      // Firefox can revert the hand-back to the hidden state, leaving the list's circle invisible for good.
      gsap.set(m, { clearProps: "opacity,visibility" });
    };
  }, [slug, mode, mini]);

  const p = getProject(slug)!;
  return createPortal(
    <div ref={root} inert aria-hidden className="fixed inset-0 z-40">
      <CircleScene p={p} next={nextProject(slug)} />
    </div>,
    document.body,
  );
}
