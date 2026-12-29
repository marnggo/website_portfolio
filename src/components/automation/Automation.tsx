"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Flow } from "@/components/automation/Flow";
import { crossingTo, lineY, setCrossing, span } from "@/components/automation/line";
import { Case, Faults, Tests } from "@/components/automation/Proof";
import { Nav } from "@/components/site/Nav";
import { Switch } from "@/components/site/Switch";
import { onReveal } from "@/components/site/Transition";
import { contactEmail, projects } from "@/data/projects";
import { showcase, workflows, type Workflow } from "@/data/workflows";
import { useHydrated, useNarrow, usePhone } from "@/lib/phone";
import { scrollToId } from "@/lib/scrollTarget";
import { reduced, v } from "@/lib/site";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const FLAT = { scaleX: 0 }; // a step turned edge-on
const FACE = { scaleX: 1 };
const WHITE = { "--ground": "#fff", "--grey": "#666", background: "#fff", color: "#000" } as CSSProperties;
const ground = (w: Workflow) => ({ "--ground": w.color, "--grey": w.dim, background: w.color, color: w.ink }) as CSSProperties;

/* The picked workflow lives in the address (/automation#support), so a link can open one and Back returns to it. */
const listen = (cb: () => void) => {
  addEventListener("hashchange", cb);
  return () => removeEventListener("hashchange", cb);
};
const usePicked = () => {
  const hash = useSyncExternalStore(listen, () => location.hash, () => "");
  return Math.max(0, workflows.findIndex((w) => `#${w.id}` === hash));
};
const pick = (id: string) => {
  history.replaceState(null, "", `#${id}`);
  dispatchEvent(new HashChangeEvent("hashchange")); // replaceState does not fire it
  scrollToId("workflow");
};

const Rise = ({ children }: { children: ReactNode }) => (
  <span className="mask">
    <span data-rise>{children}</span>
  </span>
);

/** A plain link to a workflow, so it can be copied or opened in a tab; a click opens it here. */
const Pick = ({ w, on, children, className }: { w: Workflow; on: boolean; children: ReactNode; className?: string }) => (
  <a
    href={`#${w.id}`}
    aria-current={on || undefined}
    className={className}
    onClick={(e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      pick(w.id);
    }}
  >
    {children}
  </a>
);

/** Everything about the picked workflow. It is made again for each one, so its diagram draws itself each time. */
function Picked({ w, narrow }: { w: Workflow; narrow: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ScrollTrigger.refresh(); // the workflows are not equally long
      if (reduced()) return;
      const q = gsap.utils.selector(root);
      const seen = (trigger: Element, start: string) => ({ trigger, start, once: true });
      q(".case-h2").forEach((el) => {
        const t = SplitText.create(el, { type: "lines", mask: "lines" });
        gsap.from(t.lines, { yPercent: 110, duration: 1.1, stagger: 0.08, ease: "expo.out", scrollTrigger: seen(el, "top 88%") });
      });
      if (narrow) return;
      gsap
        .timeline({ scrollTrigger: seen(q(".flow-stage")[0], "top 85%") })
        .fromTo(q("[data-flip]"), FLAT, { ...FACE, duration: 0.7, stagger: 0.06, ease: "back.out(1.3)", clearProps: "transform" })
        .fromTo(q("[data-draw]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, stagger: 0.05, ease: "power2.inOut" }, 0.25)
        .from(q("[data-tip]"), { autoAlpha: 0, duration: 0.5, ease: "none" }, 0.8);
      if (w.tests) gsap.from(q("[data-up]"), { yPercent: 110, duration: 1.1, stagger: 0.08, ease: "expo.out", scrollTrigger: seen(q(".stats")[0], "top 85%") });
      gsap.from(q("[data-grow]"), { scaleX: 0, duration: 1.2, ease: "expo.out", scrollTrigger: seen(q(".change")[0], "top 85%") });
    },
    { scope: root, dependencies: [narrow], revertOnUpdate: true },
  );

  return (
    <div ref={root}>
      <section className="auto-part" data-over style={ground(w)}>
        <header className="flow-head">
          <div>
            <h2 className="case-h2">{w.title}</h2>
            <p className="font-bold">{w.team}</p>
            <p>{w.problem}</p>
            <p className="status" data-built={!!w.tests || undefined}>
              {w.tests ? "Built and tested" : "Design"}
            </p>
          </div>
          <dl>
            {w.kpis.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </header>
        <Flow w={w} narrow={narrow} />
        {w.example && (
          <div className="run">
            <div>
              <h3>How one case runs</h3>
              <p className="t-grey">An invented example that shows the order and timing of each step.</p>
            </div>
            <ol>
              {w.example.map(([when, what]) => (
                <li key={when}>
                  <h4>{when}</h4>
                  <p>{what}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
      <section className="auto-part" data-over style={WHITE}>
        <Tests w={w} onPick={pick} />
      </section>
      <section className="auto-part" data-over style={ground(w)}>
        <Case w={w} />
      </section>
    </div>
  );
}

/**
 * The automation side of the site: the six workflows of the Figma file's Client Showcase. The home page's discs
 * have tipped over and stretched into the lines of the list. Picking a workflow opens it below.
 */
export function Automation() {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const flood = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const leaving = useRef(false);
  const router = useRouter();
  const phone = usePhone();
  const narrow = useNarrow();
  const hydrated = useHydrated();
  const [came] = useState(() => crossingTo("automation")?.at?.t ?? null); // how far Home has drawn the lines of the list
  const [top, setTop] = useState(true);
  const sel = usePicked();
  const w = workflows[sel];
  const next = workflows[(sel + 1) % workflows.length];

  // The bars at the top and the foot take the colours of the section they lie on.
  useEffect(() => {
    const el = root.current!;
    const update = () => {
      const parts = [...el.querySelectorAll<HTMLElement>("[data-over]")];
      const wear = (bar: HTMLElement | null, y: number) => {
        const s = parts.find((p) => p.getBoundingClientRect().bottom > y)?.style;
        for (const k of ["--ground", "--grey"]) bar?.style.setProperty(k, s?.getPropertyValue(k) ?? "");
        bar?.style.setProperty("--ink", s?.color ?? "");
      };
      wear(el.querySelector(":scope > header"), 24);
      wear(bar.current, innerHeight - 24);
      setTop(scrollY < innerHeight * 0.4);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [sel, narrow]);

  // The empty scrollbar gutter beside the page belongs to <html>, so the ground has to reach it too.
  useEffect(() => {
    const html = document.documentElement;
    html.style.backgroundColor = w.color;
    return () => void (html.style.backgroundColor = "");
  }, [w.color]);

  // In the row at the foot, a phone shows only some of the names: keep the picked one among them.
  useEffect(() => {
    const row = bar.current!.querySelector("ul")!;
    const a = row.querySelector<HTMLElement>("[aria-current]")!;
    row.scrollTo({ left: a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: reduced() ? "auto" : "smooth" });
  }, [sel, phone]);

  /* ------------------------------------------------------------ arriving and leaving */

  /** How far each line of the list is from the one Home draws: nothing on a desktop, where they are the same. */
  const home = (i: number, el: Element) => lineY(i, innerWidth, innerHeight) - el.getBoundingClientRect().top + Number(gsap.getProperty(el, "y"));

  const { contextSafe } = useGSAP(
    () => {
      if (!hydrated) return;
      setCrossing(null);
      const open = () => void (location.hash && scrollY < 8 && scrollToId("workflow")); // a link to one workflow goes on to it
      if (reduced()) return onReveal(open);
      const q = gsap.utils.selector(root);
      const from = came !== null && !played.current;
      const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
      if (from) {
        // The lines go on growing from where Home had them.
        const drawn = q(".pick [data-rule]").map((el, i) => {
          const { left, width } = el.getBoundingClientRect();
          const { a, b } = span(came, i, projects.length, innerWidth, innerHeight, left);
          return { x: a - left, scaleX: (b - a) / width };
        });
        tl.from(q(".pick [data-rule]"), { y: home, x: (i) => drawn[i].x, scaleX: (i) => drawn[i].scaleX, transformOrigin: "0 50%", duration: 0.8, clearProps: "transform" }, 0);
        root.current!.querySelector<HTMLElement>("[data-stay] .switch [aria-current]")?.focus({ preventScroll: true }); // the link that was pressed went with the old page
      } else {
        tl.from(q("[data-char]"), { yPercent: 105, duration: 1.3, stagger: 0.06 }, 0).from(q(".pick [data-rule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.2, stagger: 0.05, ease: "expo.inOut", clearProps: "transform" }, 0.1);
      }
      tl.from(
        q("[data-rise]").filter((el) => !from || !el.closest("header, [data-stay]")),
        { yPercent: 110, duration: 1, stagger: 0.015 },
        from ? 0 : 0.4,
      );
      const cancel = onReveal(() => {
        played.current = true;
        tl.play();
        open();
      });
      return () => {
        cancel();
        played.current = false;
      };
    },
    { scope: root, dependencies: [hydrated, narrow], revertOnUpdate: true },
  );

  /** Back to Design: the words go, and Home tips the lines they leave back into discs. From further down, the colour covers the page and the discs come out of it. */
  const leave = (from: Element) => {
    if (leaving.current) return true;
    if (reduced()) return false;
    leaving.current = true;
    root.current!.style.pointerEvents = "none";
    const q = gsap.utils.selector(root);
    const far = scrollY > 8;
    const words = q(".first [data-rise]").filter((el) => !el.closest("[data-stay]"));
    const tl = gsap.timeline({
      delay: from.closest("#menu-sheet") ? 0.4 : 0, // the menu is still closing
      onComplete: () => {
        setCrossing({ to: "home", color: w.color, ink: w.ink, dim: w.dim, far });
        router.push("/", { scroll: false });
      },
    });
    if (far) {
      const s = from.getBoundingClientRect();
      const pool = (r: number) => `circle(${r}px at ${s.left + s.width / 2}px ${s.top + s.height / 2}px)`;
      tl.fromTo(flood.current, { clipPath: pool(0) }, { clipPath: pool(Math.hypot(innerWidth, innerHeight)), duration: 0.6, ease: "power2.inOut" });
    } else
      tl.to(words, { yPercent: 110, duration: 0.35, stagger: { amount: 0.12, from: "end" }, ease: "power3.in", overwrite: true }, 0)
        .to(q("[data-leave]"), { autoAlpha: 0, duration: 0.25, ease: "none" }, 0.2)
        .to(q(".pick [data-rule]"), { y: home, duration: 0.45, ease: "power2.inOut", overwrite: true }, innerWidth < 1280 ? 0.2 : 0); // where they have a way to go, not through the words
    return true;
  };
  const cross = (from: Element) => contextSafe(leave)(from) as boolean;

  /* ------------------------------------------------------------ the page */

  const foot = (
    <>
      <Switch on cross={cross} />
      <span className="flex flex-wrap gap-x-7">
        <span data-leave className="t-grey">
          Logos belong to their owners
        </span>
        © 2026 marn
      </span>
    </>
  );

  return (
    <div ref={root} className="auto case overflow-x-clip" style={ground(w)}>
      <Nav current="work" giant={top} cross={cross} />
      {/* The colour the page is covered with when it is left from further down. */}
      <div ref={flood} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" style={{ background: w.color, clipPath: "circle(0px)" }} />
      <main>
        <section data-over className="first" style={ground(w)} aria-label="The six workflows">
          <h1 data-wordmark className="absolute font-bold leading-none tracking-[-0.055em]" style={phone ? { left: 12, top: -4, fontSize: 76, zIndex: 41 } : { left: v(14), top: v(-18), fontSize: v(168), zIndex: 41 }}>
            <span aria-hidden className="flex">
              {"marn".split("").map((c, i) => (
                <span key={i} className="mask" style={{ overflowClipMargin: "0.3em" }}>
                  <span data-char>{c}</span>
                </span>
              ))}
            </span>
            <span className="sr-only">{showcase.title} by marn, Marione Ralph Galman</span>
          </h1>
          <div data-leave className="first-intro">
            <p className="font-bold">
              <Rise>{showcase.title}</Rise>
            </p>
            <p>
              <Rise>{showcase.intro}</Rise>
            </p>
            <a href={`mailto:${contactEmail}`} className="u-draw font-bold">
              <Rise>{contactEmail}</Rise>
            </a>
          </div>
          <div className="pick">
            <p data-leave aria-hidden className="pick-row pick-head t-grey">
              {["Pick a workflow", "Problem it solves", "How it works", "Status"].map((t) => (
                <Rise key={t}>{t}</Rise>
              ))}
            </p>
            <ul>
              {workflows.map((x, i) => (
                <li key={x.id}>
                  <i data-rule aria-hidden />
                  <Pick w={x} on={i === sel} className="pick-row">
                    <b className="mask">
                      <span data-rise>
                        <span className="u-draw">{x.full}</span>
                      </span>
                    </b>
                    <span className="mask">
                      <span data-rise>{x.solves}</span>
                    </span>
                    <span className="mask">
                      <span data-rise>{x.how}</span>
                    </span>
                    <span className="mask">
                      <span data-rise>
                        <span className="status" data-built={!!x.tests || undefined}>
                          {x.tests ? "Built and tested" : "Design"}
                        </span>
                      </span>
                    </span>
                  </Pick>
                </li>
              ))}
            </ul>
            <i data-rule aria-hidden />
          </div>
          <div data-stay className="first-foot">
            {foot}
          </div>
        </section>

        <div id="workflow">
          <Picked key={w.id} w={w} narrow={narrow} />
        </div>

        <section className="auto-part" data-over style={WHITE}>
          <Faults id={w.id} />
        </section>

        <section className="auto-part auto-next" data-over style={ground(next)}>
          <p className="t-grey">Next workflow</p>
          <Pick w={next} on={false} className="group">
            <span className="block transition-transform duration-700 ease-arrive group-hover:translate-x-[0.06em]">{next.name}</span>
          </Pick>
          <div className="first-foot">{foot}</div>
        </section>
      </main>
      <nav ref={bar} aria-label="Workflows" className="auto-bar" data-off={top || undefined} inert={top}>
        <ul>
          {workflows.map((x, i) => (
            <li key={x.id}>
              <Pick w={x} on={i === sel}>
                <span className="u-draw">{x.name}</span>
              </Pick>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
