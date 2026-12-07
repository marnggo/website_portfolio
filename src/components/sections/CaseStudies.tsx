"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { FadeContent } from "@/components/FadeContent";
import { ProjectCircle } from "@/components/ProjectCircle";
import { ProjectOverlay } from "@/components/project/ProjectOverlay";
import { Rule } from "@/components/Rule";
import { projects } from "@/data/projects";
import { handoff } from "@/lib/handoff";
import { scrollTarget } from "@/lib/scrollTarget";
import { at, u } from "@/lib/stage";
import { ARRIVE, TRAVEL } from "@/lib/ease";

gsap.registerPlugin(useGSAP, Draggable, InertiaPlugin);

const FONT = 96;
const ROW = FONT * 1.26; // row pitch
const LIST_X = 460; // names start here, right of the preview
const HOOK_GAP = 76; // extra room under the active name for its one-line hook
const DRIFT = 1 / 7; // names per second
const CIRCLE = 360; // Figma px, the preview of the active (or hovered) project
const START = 1; // Shader Studio is on the line the first time the work comes into view
const N = projects.length;
// Two copies, so the seven visible rows never show the same row twice while it loops.
const ROWS = [...projects, ...projects];
const R = ROWS.length;

/** Signed distance (in rows) from the line, wrapped into [-R/2, R/2). */
const offsetOf = (j: number, p: number) => gsap.utils.wrap(-R / 2, R / 2, j - p);
const rowAt = (p: number) => gsap.utils.wrap(0, R, Math.round(p));
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** The whole-number position nearest p whose row shows this project. */
function nearest(slug: string, p: number) {
  const base = Math.round(p);
  for (let d = 0; d <= R / 2; d++) for (const s of [d, -d]) if (ROWS[rowAt(base + s)].slug === slug) return base + s;
  return base;
}

/** Frame "Case Studies" (68:30): the list drifts upward and loops; drag, click or arrow keys bring a name to the line. */
export function CaseStudies() {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(START);
  const goTo = useRef<(p: number) => void>(() => {});
  const p = useRef(START);
  const dragged = useRef(false);
  const mini = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const point = useRef<(x: number, y: number, link: HTMLElement | null) => void>(() => {});
  const [scene, setScene] = useState<{ slug: string; mode: "open" | "close" } | null>(null);
  const ctl = useRef<{ hold: () => void; drift: (delay: number) => void }>({ hold() {}, drift() {} });
  const router = useRouter();

  useGSAP(
    () => {
      const section = root.current!;
      const rows = gsap.utils.toArray<HTMLElement>("[data-row]", section);
      const setY = rows.map((r) => gsap.quickSetter(r, "y", "px"));
      // Each row carries its own hook, so it rides with its name and fades out as the name leaves the line.
      const setHook = rows.map((r) => gsap.quickSetter(r.querySelector("[data-hook]"), "opacity"));
      // Draggable measures its target, so the stand-in it drags lives in the page.
      const proxy = section.appendChild(document.createElement("div"));
      proxy.hidden = true;
      const state = { speed: 0 };
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let rowPx = 0;
      let gapPx = 0;
      let onScreen = true;
      let resume: gsap.core.Tween | undefined;
      let hovered: HTMLElement | null = null;

      const measure = () => {
        const s = Math.min(section.clientWidth / 1440, section.clientHeight / 1024);
        rowPx = s * ROW;
        gapPx = s * HOOK_GAP;
      };
      const render = () => {
        // Names below the line slide down to make room for the hook; the gap opens as a name passes the line.
        rows.forEach((_, j) => {
          const off = offsetOf(j, p.current);
          setY[j](off * rowPx + gsap.utils.clamp(0, 1, off) * gapPx);
          setHook[j](gsap.utils.clamp(0, 1, 1 - Math.abs(off) * 2.2));
        });
        setActive(rowAt(p.current));
      };
      // Hand control back to the drift after a pause; reduced motion keeps it still.
      const drift = (delay: number) => {
        resume?.kill();
        state.speed = 0;
        if (!reduced) resume = gsap.to(state, { speed: 1, duration: 0.35, ease: TRAVEL, delay });
      };
      const hold = () => {
        gsap.killTweensOf(p);
        resume?.kill();
        state.speed = 0;
      };

      const tick = (_t: number, dt: number) => {
        if (!onScreen) return;
        // The list waits while the mouse is on a name.
        if (!hovered) p.current += (state.speed * DRIFT * dt) / 1000;
        render();
      };

      goTo.current = (target) => {
        hold();
        gsap.to(p, { current: target, duration: 0.6, ease: ARRIVE, onComplete: () => drift(0.15) });
      };

      const [drag] = Draggable.create(proxy, {
        type: "y",
        trigger: list.current!,
        inertia: true,
        dragClickables: true,
        snap: { y: (v: number) => Math.round(v / rowPx) * rowPx },
        onPress() {
          hold();
          dragged.current = false;
          gsap.set(proxy, { y: -p.current * rowPx });
          this.update();
        },
        onDrag() {
          dragged.current = true;
          p.current = -this.y / rowPx;
        },
        onThrowUpdate() {
          p.current = -this.y / rowPx;
        },
        onRelease() {
          if (!this.isThrowing) drift(0.15);
        },
        onThrowComplete: () => drift(0.15),
      });

      point.current = (x, y, link) => {
        if (link !== hovered) {
          if (hovered && !reduced) gsap.to(hovered, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: ARRIVE, overwrite: "auto" });
          hovered = link;
        }
        if (!link || reduced) return;
        // The name leans toward the mouse, measured from its row so its own movement does not feed back.
        const row = link.parentElement!.getBoundingClientRect();
        const dx = x - (row.left + row.width / 2);
        const dy = y - (row.top + row.height / 2);
        gsap.to(link, { x: dx * 0.08, y: dy * 0.25, rotation: dx * 0.004, duration: 0.5, ease: ARRIVE, overwrite: "auto" });
      };

      ctl.current = { hold, drift };
      measure();
      const ro = new ResizeObserver(() => {
        measure();
        render();
      });
      ro.observe(section);
      // Still until the index is fully in view, so the pan in arrives on START; the first arrival holds it a beat.
      let seen = false;
      const io = new IntersectionObserver(
        ([e]) => {
          onScreen = e.intersectionRatio >= 0.9;
          if (onScreen && !seen) {
            seen = true;
            drift(1);
          }
        },
        { threshold: [0, 0.9] },
      );
      io.observe(section);
      gsap.ticker.add(tick);

      // Shown again after "Back to work": land on that project and play the close; drift starts after it.
      const closing = handoff.closing;
      if (closing) p.current = nearest(closing, p.current);
      render();
      // Next frame: the pan around this list pins after this effect.
      const raf = closing ? requestAnimationFrame(() => window.scrollTo(0, scrollTarget(section))) : 0;
      // Back from a project: the big circle shrinks back into the preview.
      if (closing && !reduced) setScene({ slug: closing, mode: "close" });
      else {
        handoff.closing = null;
        setScene(null);
        drift(1);
      }

      return () => {
        cancelAnimationFrame(raf);
        gsap.ticker.remove(tick);
        ro.disconnect();
        io.disconnect();
        drag.kill();
        proxy.remove();
      };
    },
    { scope: root },
  );

  // Keep keyboard focus on the name that is on the line.
  useEffect(() => {
    if (!list.current?.contains(document.activeElement)) return;
    list.current.querySelector<HTMLElement>(`[data-row="${active}"] a`)?.focus({ preventScroll: true });
  }, [active]);

  // The preview answers each change of project with a small elastic pop.
  const shown = ROWS[hover ?? active].slug;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(pop.current, { scale: 0.88 }, { scale: 1, duration: 0.8, ease: ARRIVE, overwrite: true });
  }, [shown]);

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    goTo.current(Math.round(p.current) + step);
  };

  // A drag never opens a project; clicking another name brings it to the line first.
  const onClick = (e: MouseEvent) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>("[data-row]");
    if (!row) return;
    if (dragged.current) return e.preventDefault();
    const j = Number(row.dataset.row);
    if (j === active) {
      // Open with the circle transition; modified clicks and reduced motion just follow the link.
      if (!plainClick(e) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      ctl.current.hold();
      router.prefetch(`/work/${ROWS[j].slug}`);
      setScene({ slug: ROWS[j].slug, mode: "open" });
      return;
    }
    e.preventDefault();
    goTo.current(Math.round(p.current) + Math.round(offsetOf(j, Math.round(p.current))));
  };

  // Mouse only: a tap on a phone should not leave a circle behind.
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const link = (e.target as HTMLElement).closest<HTMLElement>("[data-row] a");
    point.current(e.clientX, e.clientY, link);
    const j = link ? Number(link.parentElement!.dataset.row) : null;
    if (j !== hover) setHover(j);
  };
  const onLeave = () => {
    point.current(0, 0, null);
    setHover(null);
  };

  const copy = Math.floor(active / N); // the copy screen readers see
  return (
    <section ref={root} id="work" className="stage bg-white" aria-label="Case studies">
      <Rule x1={0} x2={54} weight={0.53} />
      <h2 className="font-inter leading-[1.4]" style={at({ l: 40, t: 32, fs: 20 })}>
        Work ({N})
      </h2>
      {/* Beside the names, showing the active project (or the hovered one), so it works without a mouse.
          ProjectOverlay grows the open circle out of (and closes it back into) `mini`. */}
      <div className="pointer-events-none absolute z-10" style={at({ l: 40, cy: 512 - CIRCLE / 2, w: CIRCLE, h: CIRCLE })}>
        <div ref={mini} className="size-full">
          <FadeContent blur duration={1200} className="size-full">
            <div ref={pop} className="size-full">
              <ProjectCircle slug={shown} className="size-full" />
            </div>
          </FadeContent>
        </div>
      </div>
      <ul
        ref={list}
        aria-label="Projects. Arrow keys move the list."
        data-cursor="drag"
        onKeyDown={onKey}
        onClickCapture={onClick}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="absolute inset-0 touch-none select-none"
        style={{
          maskImage: `linear-gradient(to bottom, transparent ${u(38)}, #000 ${u(150)}, #000 calc(100% - ${u(144)}), transparent calc(100% - ${u(25)}))`,
        }}
      >
        {ROWS.map((proj, j) => (
          <li
            key={j}
            data-row={j}
            aria-hidden={Math.floor(j / N) !== copy}
            className="absolute flex w-full items-center"
            style={{
              // One row tall and centred on the line; GSAP owns the transform.
              top: `calc(50% - ${u(ROW / 2)})`,
              height: u(ROW),
              paddingLeft: u(LIST_X),
              transform: `translateY(${u(offsetOf(j, START) * ROW)})`,
            }}
          >
            {/* The index's hairline, riding with its row. */}
            <span aria-hidden className="pointer-events-none absolute top-0 h-px bg-black/15" style={{ left: u(LIST_X), right: u(40) }} />
            <Link
              href={`/work/${proj.slug}`}
              tabIndex={j === active ? 0 : -1}
              data-cursor={j === active ? "open" : "pick"}
              draggable={false}
              className={`whitespace-nowrap font-outfit leading-[1.26] transition-colors duration-300 ${j === active ? "font-black text-black" : "font-normal text-muted hover:text-black/60"}`}
              style={{ fontSize: u(FONT) }}
            >
              {proj.name}
            </Link>
            {/* A quiet nudge that the name on the line opens its project. */}
            <span
              aria-hidden
              className={`pointer-events-none absolute font-inter text-black/45 transition-opacity duration-500 ${j === active ? "opacity-100" : "opacity-0"}`}
              style={{ right: u(40), fontSize: u(15) }}
            >
              Click to open
            </span>
            <p
              data-hook
              aria-hidden={j !== active}
              className="pointer-events-none absolute top-full font-inter leading-[1.4] opacity-0"
              style={{ left: u(LIST_X + 4), marginTop: u(2), width: u(640), fontSize: u(20) }}
            >
              {proj.summary}
            </p>
          </li>
        ))}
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
            ctl.current.drift(0.15);
            list.current?.querySelector<HTMLElement>(`[data-row="${active}"] a`)?.focus({ preventScroll: true });
          }}
        />
      )}
    </section>
  );
}
