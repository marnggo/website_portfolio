"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { ProjectCircle } from "@/components/ProjectCircle";
import { ProjectOverlay } from "@/components/project/ProjectOverlay";
import { projects } from "@/data/projects";
import { ARRIVE } from "@/lib/ease";
import { handoff } from "@/lib/handoff";
import { m } from "@/lib/phone";

const START = 1; // Shader Studio first, as on desktop
const CYCLE = 4.5; // seconds each project stays highlighted
const AFTER_TAP = 9; // a tap holds its pick longer before the cycle moves on
// The one big circle: 300 of the 390 design, but never so tall that the list falls off a short phone.
const CIRCLE = `min(${m(300)}, 40svh)`;
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * Work on a phone: one big circle on the horizon plays the highlighted project's live preview, and the highlight
 * cycles down the list under it, opening each description in turn. Tap a row to highlight it; tap the circle or
 * the highlighted row to zoom the circle into the project, and "Back to work" zooms it back into the circle.
 */
export function PhoneWork() {
  const root = useRef<HTMLElement>(null);
  const mini = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [active, setActive] = useState(START);
  const [hold, setHold] = useState(CYCLE); // seconds until the highlight moves on
  const [inView, setInView] = useState(false);
  // Client-only: Work renders this after hydration, so the browser APIs are there on the first render.
  const [reduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [scene, setScene] = useState<{ slug: string; mode: "open" | "close" } | null>(null);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  // The cycle: only while the list is on screen and nothing is zooming.
  const cycling = inView && !scene && !reduced;
  useEffect(() => {
    if (!cycling) return;
    const t = setTimeout(() => {
      setActive((a) => (a + 1) % projects.length);
      setHold(CYCLE);
    }, hold * 1000);
    return () => clearTimeout(t);
  }, [cycling, active, hold]);

  // Each time the list shows, before paint. Next keeps a page it left mounted but hidden, so this also runs when
  // the list comes back from a project: clear the zoom that opened it, and if "Back to work" sent us, highlight
  // that project, put its row on screen under the cover and shrink the big circle back into it.
  useGSAP(
    () => {
      const closing = handoff.closing;
      const i = projects.findIndex((p) => p.slug === closing);
      if (i < 0) return void setScene(null);
      setActive(i);
      setHold(CYCLE);
      window.scrollTo(0, mini.current!.getBoundingClientRect().top + window.scrollY - 80);
      if (reduced) {
        handoff.closing = null;
        setScene(null);
      } else setScene({ slug: closing!, mode: "close" });
    },
    { scope: root },
  );

  // The preview answers each change of project with a small elastic pop, as on desktop.
  useGSAP(() => {
    if (!reduced) gsap.fromTo(pop.current, { scale: 0.88 }, { scale: 1, duration: 0.8, ease: ARRIVE, overwrite: true });
  }, { dependencies: [active] });

  const onRow = (e: MouseEvent, i: number) => {
    if (i !== active) {
      e.preventDefault();
      setActive(i);
      setHold(AFTER_TAP);
      return;
    }
    // The highlighted one opens, with the zoom; modified clicks and reduced motion just follow the link.
    if (!plainClick(e) || reduced) return;
    e.preventDefault();
    router.prefetch(`/work/${projects[i].slug}`);
    setScene({ slug: projects[i].slug, mode: "open" });
  };

  return (
    <section ref={root} id="work" aria-label="Case studies" className="bg-white" style={{ paddingTop: m(64), paddingBottom: m(24) }}>
      <h2 className="font-inter leading-[1.4]" style={{ fontSize: m(18), margin: `0 ${m(20)} ${m(16)}` }}>
        Work ({projects.length})
      </h2>
      {/* The horizon runs into the circle's edges, as in the hero. */}
      <div className="flex items-center" style={{ marginBottom: m(8) }}>
        <span aria-hidden className="h-px flex-1 bg-black" />
        <Link
          href={`/work/${projects[active].slug}`}
          onClick={(e) => onRow(e, active)}
          aria-label={`Open ${projects[active].name}`}
          className="block shrink-0 rounded-full"
          style={{ width: CIRCLE }}
        >
          <div ref={mini} className="aspect-square">
            <div ref={pop} className="size-full">
              <ProjectCircle key={projects[active].slug} slug={projects[active].slug} className="size-full" />
            </div>
          </div>
        </Link>
        <span aria-hidden className="h-px flex-1 bg-black" />
      </div>
      <ul className="border-b border-black/15" style={{ margin: `0 ${m(20)}` }}>
        {projects.map((p, i) => {
          const on = i === active;
          return (
            <li key={p.slug} data-slug={p.slug} className="relative border-t border-black/15">
              <Link
                href={`/work/${p.slug}`}
                aria-current={on ? "true" : undefined}
                onClick={(e) => onRow(e, i)}
                className="block"
                style={{ padding: `${m(12)} 0` }}
              >
                <span
                  className={`block font-outfit leading-[1.1] transition-colors duration-500 ${on ? "font-bold text-black" : "font-normal text-black/70"}`}
                  style={{ fontSize: m(28) }}
                >
                  {p.name}
                </span>
                {/* Opens under the highlighted name; grid rows animate from nothing to its height. */}
                <span
                  className="grid transition-[grid-template-rows,opacity] duration-700 ease-arrive motion-reduce:transition-none"
                  style={{ gridTemplateRows: on ? "1fr" : "0fr", opacity: on ? 1 : 0 }}
                  aria-hidden={!on}
                >
                  <span className="overflow-hidden">
                    <span className="block font-inter leading-[1.4]" style={{ fontSize: m(14), paddingTop: m(8) }}>
                      {p.summary}
                    </span>
                    <span className="mt-2 inline-block font-inter font-bold underline underline-offset-4" style={{ fontSize: m(14) }}>
                      See the project
                    </span>
                  </span>
                </span>
              </Link>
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
          }}
        />
      )}
    </section>
  );
}
