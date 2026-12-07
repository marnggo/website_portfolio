"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { FadeContent } from "@/components/FadeContent";
import { contactEmail } from "@/data/projects";
import { introDone } from "@/lib/intro";
import { scrollToId } from "@/lib/scrollTarget";
import { at, u } from "@/lib/stage";
import { ARRIVE } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

// What I make, each with its line: the list finishes the statement above the horizon.
const ITEMS = [
  { word: "INTERFACES", line: "Interfaces and prototypes, designed and built by the same person." },
  { word: "SOFTWARE", line: "Software for the web and mobile, in whatever stack the job needs, with tests." },
  { word: "POSTERS & TYPE", line: "Posters, type and motion, and the shaders that draw them." },
  { word: "AI WORKFLOWS", line: "AI workflows that you can pause, edit and check." },
];
const NEXT_AFTER = 3200; // ms an item holds before the list moves on by itself
const STRING_ROOM = 120; // Figma px the horizon can flex above and below its rest
const HZ_DROP = 24; // Figma px the horizon sits below the centre line
const HEAD_CLEAR = 150; // Figma px kept above the statement for the location text and the menu
const HZ = `max(calc(50% + ${u(HZ_DROP)}), calc(var(--head, 0px) + ${u(HEAD_CLEAR)}))`;

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit" });

/** Local time in Manila, set after mount (the server's clock would not match) and kept to the minute. */
function useManilaTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/**
 * Frame "Statement": "{MARN} DESIGNS AND BUILDS-" stands on the horizon, and the list under it finishes
 * the sentence in the Work index's style. The horizon is a string: it leans toward the pointer as it
 * passes and is plucked by a click, which also moves the list on. Hovering the name springs its braces.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const line = useRef<SVGPathElement>(null);
  const pluckRef = useRef<(x: number) => void>(() => {});
  const [i, setI] = useState(0);
  const held = useRef(false);
  const time = useManilaTime();

  // Fit "{MARN} DESIGNS" to the width; "AND BUILDS-" takes the same size.
  useEffect(() => {
    const el = head.current!;
    const [first, second] = Array.from(el.children) as HTMLElement[];
    const fit = () => {
      first.style.fontSize = "100px";
      const size = `${(100 * el.clientWidth) / first.scrollWidth}px`;
      first.style.fontSize = second.style.fontSize = size;
      // The horizon (--hz) reads this to keep the statement clear of the top-left text and the menu.
      // Both go on the pan track so the work index's stub of the line meets the same horizon.
      const track = root.current!.parentElement!;
      track.style.setProperty("--head", `${el.offsetHeight}px`);
      track.style.setProperty("--hz", HZ);
    };
    fit();
    document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The list moves on by itself unless the pointer is resting on it; any change restarts the wait.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => !held.current && setI((n) => (n + 1) % ITEMS.length), NEXT_AFTER);
    return () => clearTimeout(id);
  }, [i]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const path = line.current!;
        const svg = path.ownerSVGElement!;
        let W = 0, H = 0;
        let flat = false;
        const size = () => {
          W = svg.clientWidth;
          H = svg.clientHeight;
          svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
          flat = false;
        };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(svg);

        // bend: how far the string leans toward the pointer, at px. pluck: a damped ring from a click at cx.
        const s = { px: 0, bend: 0, goal: 0, cx: 0, amp: 0, t0: 0 };
        const move = (e: PointerEvent) => {
          const r = svg.getBoundingClientRect();
          const dy = e.clientY - (r.top + r.height / 2);
          const reach = el.clientHeight * 0.3;
          s.px = e.clientX - r.left;
          // Strongest a little off the line, nothing beyond reach: a finger near a string, not a magnet.
          s.goal = gsap.utils.clamp(-H * 0.4, H * 0.4, dy * 0.35 * Math.max(0, 1 - Math.abs(dy) / reach));
        };
        const leave = () => void (s.goal = 0);
        pluckRef.current = (x) => {
          const r = svg.getBoundingClientRect();
          s.cx = x - r.left;
          s.amp = H * 0.28;
          s.t0 = performance.now();
        };

        const draw = () => {
          s.bend += (s.goal - s.bend) * 0.1;
          const t = (performance.now() - s.t0) / 1000;
          const ring = s.amp * Math.sin(t * Math.PI * 2 * 3) * Math.exp(-t * 3.2);
          if (Math.abs(s.bend) < 0.05 && Math.abs(ring) < 0.05) {
            if (!flat) path.setAttribute("d", `M0 ${H / 2}H${W}`);
            flat = true;
            return;
          }
          flat = false;
          const w1 = W * 0.09, w2 = W * 0.2;
          let d = "";
          for (let k = 0; k <= 96; k++) {
            const x = (k / 96) * W;
            const y = H / 2 + s.bend * Math.exp(-(((x - s.px) / w1) ** 2)) + ring * Math.exp(-(((x - s.cx) / w2) ** 2));
            d += `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          path.setAttribute("d", d);
        };
        gsap.ticker.add(draw);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);

        // The horizon draws in from the left as the loader hands over.
        gsap.set(svg, { scaleX: 0, transformOrigin: "left center" });
        let live = true;
        introDone.then(() => void (live && gsap.to(svg, { scaleX: 1, duration: 1.6, ease: ARRIVE })));

        // Hovering the name springs its braces open; leaving snaps them shut.
        const h = head.current!;
        const [open, close] = gsap.utils.toArray<HTMLElement>("[data-brace]", h);
        const spring = (to: number, ease: string) => {
          gsap.to(open, { xPercent: -to, rotation: -to / 4, duration: 0.7, ease, overwrite: "auto" });
          gsap.to(close, { xPercent: to, rotation: to / 4, duration: 0.7, ease, overwrite: "auto" });
        };
        const enter = () => spring(28, "back.out(2.5)");
        const exit = () => spring(0, "elastic.out(1.2, 0.35)");
        h.addEventListener("pointerenter", enter);
        h.addEventListener("pointerleave", exit);

        return () => {
          live = false;
          ro.disconnect();
          gsap.ticker.remove(draw);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
          h.removeEventListener("pointerenter", enter);
          h.removeEventListener("pointerleave", exit);
          pluckRef.current = () => {};
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Every click plucks the horizon; a click that is not on a link or the list also moves the list on.
  const click = (e: MouseEvent) => {
    pluckRef.current(e.clientX);
    if ((e.target as Element).closest("a, button")) return;
    setI((n) => (n + 1) % ITEMS.length);
  };
  const pick = (n: number) => {
    held.current = true;
    setI(n);
  };

  return (
    <section ref={root} id="top" className="stage ph-hero select-none bg-white" aria-label="Intro" onClick={click} style={{ "--hz": HZ } as CSSProperties}>
      <svg aria-hidden viewBox="0 0 100 2" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 w-full overflow-visible" style={{ top: `calc(var(--hz) - ${u(STRING_ROOM)})`, height: u(STRING_ROOM * 2) }}>
        {/* A flat line until the string's draw loop takes over (and for good under reduced motion). */}
        <path ref={line} d="M0 1H100" vectorEffect="non-scaling-stroke" stroke="#000" strokeWidth={1} fill="none" />
      </svg>

      <FadeContent afterIntro blur className="ph-hero-head" style={{ position: "absolute", left: u(40), right: u(40), bottom: `calc(100% - var(--hz) + ${u(10)})` }}>
        <h1 ref={head} data-cursor="hello" className="font-outfit font-bold uppercase leading-[0.95]">
          <span className="block w-max whitespace-nowrap">
            <span data-brace className="inline-block">{"{"}</span>MARN<span data-brace className="inline-block">{"}"}</span> DESIGNS
          </span>
          {/* The hyphen leaves the sentence hanging; the list below finishes it. */}
          <span className="block whitespace-nowrap">AND BUILDS-</span>
        </h1>
      </FadeContent>

      <FadeContent afterIntro blur delay={200} className="ph-hero-list" style={{ position: "absolute", left: "50%", top: `calc(var(--hz) + ${u(20)})` }}>
        <ul className="font-outfit uppercase" onPointerLeave={() => (held.current = false)}>
          {ITEMS.map((it, n) => (
            <li key={it.word}>
              <button
                type="button"
                aria-pressed={n === i}
                onPointerEnter={() => pick(n)}
                onFocus={() => pick(n)}
                onBlur={() => (held.current = false)}
                className={`ph-hero-item whitespace-nowrap leading-[1.2] transition-colors duration-300 ${n === i ? "font-black text-black" : "font-normal text-muted hover:text-black/60"}`}
                style={{ fontSize: u(44) }}
              >
                {it.word}
              </button>
              {n === i && (
                <p className="ph-hero-desc font-inter normal-case leading-[1.4]" style={{ fontSize: u(18), maxWidth: u(440), paddingBottom: u(8) }}>
                  <a
                    href="#work"
                    data-cursor="open"
                    className="hero-line"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToId("work");
                    }}
                  >
                    {it.line}
                  </a>
                </p>
              )}
            </li>
          ))}
        </ul>
      </FadeContent>

      <FadeContent afterIntro blur delay={350} className="ph-hero-time" style={at({ l: 40, t: 32, fs: 18 })}>
        <p className="font-inter leading-[1.4] tabular-nums">
          Philippines{time && <>, <time>{time}</time></>}
          <br />
          Working globally.
        </p>
      </FadeContent>
      <FadeContent afterIntro blur delay={450} className="max-md:hidden" style={at({ l: 40, b: 944, fs: 18 })}>
        <p className="font-inter leading-[1.4]">
          <a href={`mailto:${contactEmail}`} className="underline-offset-4 hover:underline">{contactEmail}</a>
          <br />
          © 2026 Marione Galman. All rights reserved.</p>
      </FadeContent>
    </section>
  );
}
