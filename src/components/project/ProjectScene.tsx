"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { CircleScene } from "@/components/project/CircleScene";
import { clearFlood } from "@/components/project/Detail";
import type { Project } from "@/data/projects";
import { handoff } from "@/lib/handoff";
import { ARRIVE, TRAVEL } from "@/lib/ease";
import { scrollToY } from "@/lib/scrollTarget";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollToPlugin);

const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * The project page: the circle view lies over the detail view and is pinned for half a screen of
 * scrolling, while an iris opening from the circle's centre hands over to the detail view.
 */
export function ProjectScene({ p, next, children }: { p: Project; next: Project; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pinEnd = useRef(0);
  useEffect(clearFlood, [p.slug]);

  useGSAP(
    () => {
      const el = root.current!;
      const scene = el.querySelector<HTMLElement>("[data-scene]")!;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "+=50%", // a full screen held one frame for several wheel steps
          pin: true,
          scrub: reduced ? true : 0.4,
          invalidateOnRefresh: true,
          onRefresh: (st) => (pinEnd.current = st.end),
        },
      });
      if (reduced) {
        // Fade instead of moving.
        tl.to("[data-ink]", { autoAlpha: 0, duration: 0.3 }, 0)
          .to("[data-circle]", { autoAlpha: 0, duration: 0.5 }, 0)
          .to("[data-panel]", { autoAlpha: 0, duration: 0.5 }, 0.5);
      } else {
        // An iris: a hole opens at the circle's centre (the screen's centre) and widens until the whole
        // circle view is gone, so the circle opens onto the site's own slit, then onto the page.
        // A clip-path, not a mask: clipping also clips hit-testing, so what shows through the hole can be hovered and clicked.
        const iris = { r: 0 };
        const clip = () => {
          const w = scene.offsetWidth, h = scene.offsetHeight, r = iris.r * (Math.hypot(w, h) / 2 + 2);
          scene.style.clipPath = r < 0.5 ? "" : `path(evenodd, "M0 0H${w}V${h}H0Z M${w / 2 - r} ${h / 2}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`;
        };
        tl.to(iris, { r: 1, duration: 1, ease: TRAVEL, onUpdate: clip }, 0)
          // The circle swells a little as it opens, so the hole reads as the circle giving way.
          .to("[data-circle]", { scale: 1.12, duration: 1, ease: TRAVEL }, 0)
          .set(scene, { autoAlpha: 0 }, 1);

        // The circle leans towards the mouse and the verb shies away from it, so the still view still answers.
        if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const drift = el.querySelector("[data-drift]");
          const verb = el.querySelector("[data-drift-verb]");
          const to = (t: Element | null, prop: string) => gsap.quickTo(t, prop, { duration: 1.1, ease: ARRIVE });
          const cx = to(drift, "x"), cy = to(drift, "y"), vx = to(verb, "x");
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || window.scrollY >= pinEnd.current) return;
            const fx = e.clientX / innerWidth - 0.5;
            const fy = e.clientY / innerHeight - 0.5;
            cx(fx * 28);
            cy(fy * 20);
            vx(fx * -36);
          };
          window.addEventListener("pointermove", move);
          return () => window.removeEventListener("pointermove", move);
        }
      }
    },
    { scope: root },
  );

  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a || !plainClick(e)) return;
    if (a.hasAttribute("data-readmore")) {
      e.preventDefault();
      scrollToY(pinEnd.current);
    } else if (a.hasAttribute("data-back")) {
      e.preventDefault();
      // Close the slit first, then the list plays the rest of the way back.
      handoff.closing = p.slug;
      const go = () => router.push("/", { scroll: false });
      if (window.scrollY > 0) scrollToY(0, { duration: Math.min(1, window.scrollY / 1500 + 0.4), onComplete: go });
      else go();
    }
  };

  // Tabbing past the circle view into the details: open the slit, so the focused link is not under the panels.
  const onFocus = (e: FocusEvent) => {
    if (!(e.target as Element).closest("[data-scene]") && window.scrollY < pinEnd.current - 1) window.scrollTo(0, pinEnd.current);
  };

  return (
    <div ref={root} className="relative" onClickCapture={onClick} onFocusCapture={onFocus}>
      {/* First in the DOM, so Tab reaches the circle view's links before the details beneath it. */}
      <div
        data-scene
        data-cursor="scroll"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-svh"
      >
        <CircleScene p={p} next={next} />
      </div>
      {children}
    </div>
  );
}
