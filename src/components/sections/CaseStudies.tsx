"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { FadeContent } from "@/components/FadeContent";
import { ProjectCircle } from "@/components/ProjectCircle";
import { ProjectOverlay } from "@/components/project/ProjectOverlay";
import { Rule } from "@/components/Rule";
import { projects } from "@/data/projects";
import { handoff } from "@/lib/handoff";
import { scrollTarget } from "@/lib/scrollTarget";
import { at, u } from "@/lib/stage";
import { ARRIVE } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

const FONT = 77;
const ROW = FONT * 1.26; // row pitch
const LIST_X = 460; // names start here, right of the preview
const CIRCLE = 360; // Figma px, the preview of the highlighted project
const START = 1; // Shader Studio first
const CYCLE = 4.5; // seconds each project stays highlighted
const AFTER_TAP = 9; // a tap holds its pick longer before the cycle moves on
const N = projects.length;
// Top of the list, so the names plus one open summary sit centred on the preview.
const LIST_TOP = 512 - (N * ROW + 64) / 2;
const REDUCED = "(prefers-reduced-motion: reduce)";
const onReducedChange = (cb: () => void) => {
  const q = matchMedia(REDUCED);
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * Frame "Case Studies" (68:30): a still index beside the preview circle. The highlight cycles down the list, as on a
 * phone; the mouse takes it over (the name leans toward the pointer) and clicking the highlighted name opens it.
 * Nothing here captures touch, so a tablet scrolls straight past.
 */
export function CaseStudies() {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const mini = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const leaning = useRef<HTMLElement | null>(null);
  const router = useRouter();
  const [active, setActive] = useState(START);
  const [hold, setHold] = useState(CYCLE); // seconds until the highlight moves on
  const [pointing, setPointing] = useState(false); // the mouse is over the list
  const [inView, setInView] = useState(false);
  const reduced = useSyncExternalStore(onReducedChange, () => matchMedia(REDUCED).matches, () => false);
  const [scene, setScene] = useState<{ slug: string; mode: "open" | "close" } | null>(null);

  useEffect(() => {
    // Mostly in view: inside the pan the panel is only "in" once it fills the screen.
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio >= 0.9), { threshold: [0, 0.9] });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  // The cycle: only while the list is on screen, the mouse is elsewhere and nothing is zooming.
  const cycling = inView && !pointing && !scene && !reduced;
  useEffect(() => {
    if (!cycling) return;
    const t = setTimeout(() => {
      setActive((a) => (a + 1) % N);
      setHold(CYCLE);
    }, hold * 1000);
    return () => clearTimeout(t);
  }, [cycling, active, hold]);

  // Shown again after "Back to work": highlight that project, bring the panel on screen and shrink the big circle
  // back into the preview.
  useGSAP(
    () => {
      const closing = handoff.closing;
      const i = projects.findIndex((p) => p.slug === closing);
      if (i < 0) return void setScene(null);
      setActive(i);
      setHold(CYCLE);
      // Next frame: the pan around this list pins after this effect.
      const raf = requestAnimationFrame(() => window.scrollTo(0, scrollTarget(root.current!)));
      if (matchMedia(REDUCED).matches) {
        handoff.closing = null;
        setScene(null);
      } else setScene({ slug: closing!, mode: "close" });
      return () => cancelAnimationFrame(raf);
    },
    { scope: root },
  );

  // The preview answers each change of project with a small elastic pop.
  useEffect(() => {
    if (!reduced) gsap.fromTo(pop.current, { scale: 0.88 }, { scale: 1, duration: 0.8, ease: ARRIVE, overwrite: true });
  }, [active, reduced]);

  const settle = (link: HTMLElement | null) => {
    if (link === leaning.current) return;
    if (leaning.current && !reduced) gsap.to(leaning.current, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: ARRIVE, overwrite: "auto" });
    leaning.current = link;
  };

  // Mouse only: the name under the pointer takes the highlight and leans toward it.
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    setPointing(true);
    const li = (e.target as HTMLElement).closest<HTMLElement>("[data-row]");
    const link = li?.querySelector<HTMLElement>("a") ?? null;
    settle(link);
    if (!li || !link) return;
    const i = Number(li.dataset.row);
    if (i !== active) setActive(i);
    if (reduced) return;
    // Measured from the still row, so the name's own movement does not feed back.
    const row = li.getBoundingClientRect();
    const dx = e.clientX - (row.left + row.width / 2);
    const dy = e.clientY - (row.top + link.offsetHeight / 2);
    gsap.to(link, { x: dx * 0.08, y: dy * 0.25, rotation: dx * 0.004, duration: 0.5, ease: ARRIVE, overwrite: "auto" });
  };
  const onLeave = () => {
    settle(null);
    setPointing(false);
    setHold(CYCLE);
  };

  // A tap on another name highlights it first; the highlighted one opens with the circle zoom.
  const onRow = (e: MouseEvent, i: number) => {
    if (i !== active) {
      e.preventDefault();
      setActive(i);
      setHold(AFTER_TAP);
      return;
    }
    // Modified clicks and reduced motion just follow the link.
    if (!plainClick(e) || reduced) return;
    e.preventDefault();
    router.prefetch(`/work/${projects[i].slug}`);
    setScene({ slug: projects[i].slug, mode: "open" });
  };

  return (
    <section ref={root} id="work" className="stage bg-white" aria-label="Case studies">
      <Rule x1={0} x2={54} weight={0.53} base="var(--hz, 50%)" />
      <h2 className="font-inter leading-[1.4]" style={at({ l: 40, t: 32, fs: 18 })}>
        Work ({N})
      </h2>
      {/* ProjectOverlay grows the open circle out of (and closes it back into) `mini`. */}
      <div className="pointer-events-none absolute z-10" style={at({ l: 40, cy: 512 - CIRCLE / 2, w: CIRCLE, h: CIRCLE })}>
        <div ref={mini} className="size-full">
          <FadeContent blur duration={1200} className="size-full">
            <div ref={pop} className="size-full">
              <ProjectCircle slug={projects[active].slug} className="size-full" />
            </div>
          </FadeContent>
        </div>
      </div>
      <ul
        ref={list}
        aria-label="Projects"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="border-b border-black/15"
        style={{ ...at({ l: LIST_X, cy: LIST_TOP }), right: u(40) }}
      >
        {projects.map((p, i) => {
          const on = i === active;
          return (
            <li key={p.slug} data-row={i} className="relative border-t border-black/15">
              <Link
                href={`/work/${p.slug}`}
                aria-current={on ? "true" : undefined}
                data-cursor={on ? "open" : "pick"}
                draggable={false}
                onClick={(e) => onRow(e, i)}
                // Keyboard only: a click or tap focuses too, and must not skip the highlight step.
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  setActive(i);
                  setHold(AFTER_TAP);
                }}
                className={`block whitespace-nowrap font-outfit leading-[1.26] transition-colors duration-300 ${on ? "font-black text-black" : "font-normal text-muted"}`}
                style={{ fontSize: u(FONT) }}
              >
                {p.name}
              </Link>
              {/* A quiet nudge that the highlighted name opens its project. */}
              <span
                aria-hidden
                className={`pointer-events-none absolute right-0 font-inter text-black/45 transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"}`}
                style={{ top: u(ROW / 2), translate: "0 -50%", fontSize: u(14) }}
              >
                Click to open
              </span>
              {/* Opens under the highlighted name; grid rows animate from nothing to its height. */}
              <div
                className="grid transition-[grid-template-rows,opacity] duration-700 ease-arrive motion-reduce:transition-none"
                style={{ gridTemplateRows: on ? "1fr" : "0fr", opacity: on ? 1 : 0 }}
                aria-hidden={!on}
              >
                <p className="overflow-hidden font-inter leading-[1.4]" style={{ width: u(640), fontSize: u(18) }}>
                  <span className="block" style={{ paddingLeft: u(4), paddingBottom: u(20) }}>
                    {p.summary}
                  </span>
                </p>
              </div>
              {/* The cycle's clock: a hairline that runs across the highlighted row until the next one takes over. */}
              {on && cycling && (
                <span
                  key={`${active}-${hold}`}
                  aria-hidden
                  className="cycle-clock absolute bottom-0 left-0 h-px bg-black"
                  style={{ "--cycle": `${hold}s` } as CSSProperties}
                />
              )}
            </li>
          );
        })}
      </ul>
      {scene && (
        <ProjectOverlay
          slug={scene.slug}
          mode={scene.mode}
          mini={mini}
          onDone={() => {
            if (scene.mode === "open") return router.push(`/work/${scene.slug}`);
            handoff.closing = null;
            setScene(null);
            list.current?.querySelector<HTMLElement>(`[data-row="${active}"] a`)?.focus({ preventScroll: true });
          }}
        />
      )}
    </section>
  );
}
