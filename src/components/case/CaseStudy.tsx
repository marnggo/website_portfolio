"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { hypothesis } from "@/components/case/hypothesis";
import { Down, goToPart, Progress } from "@/components/case/Progress";
import { Brace } from "@/components/home/Home";
import { ProjectCircle } from "@/components/ProjectCircle";
import { Nav } from "@/components/site/Nav";
import { onReveal, takeFlown, TLink, transition } from "@/components/site/Transition";
import { overviews } from "@/data/overviews";
import type { Project } from "@/data/projects";
import { useHydrated, usePhone } from "@/lib/phone";
import { getLenis } from "@/lib/scrollTarget";
import { reduced, v } from "@/lib/site";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const X = (x: number) => `calc(50% + ${v(x - 720)})`; // Figma x, kept to the centre line
const Y = (y: number) => `calc(50% + ${v(y - 450)})`; // Figma y, kept to the middle of the first screen

/** The name's width in em, letter by letter (Schibsted Grotesk Bold, tracked -4.5%). */
const ems = (name: string) => [...name].reduce((w, c) => w + (/[mwMW]/.test(c) ? 0.8 : /[iljtfrI ]/.test(c) ? 0.3 : /[A-Z]/.test(c) ? 0.62 : 0.52), 0);
/** One size per name so it stays on one line beside the disc (desktop) or across the phone. */
const titleSize = (name: string, phone: boolean) =>
  phone ? `min(84px, calc((100vw - 40px) / ${ems(name).toFixed(2)}))` : v(Math.min(200, 650 / ems(name)));

/** The two decision pictures share one height: wide ones get more of the row, but never so much that the other's words pinch. */
const columns = (shots: { w: number; h: number }[]) => {
  const [a, b] = shots.map((d) => Math.min(1.9, Math.max(0.7, d.w / d.h)));
  const first = Math.min(956, Math.max(420, (1376 * a) / (a + b)));
  return { first, second: 1376 - first, height: Math.min(660, Math.max(500, Math.min(first / a, (1376 - first) / b))) };
};

/**
 * One project. The first screen is its name and its disc between brackets; scrolling blows the brackets off
 * and floods the screen with the project's colour from behind the disc, and the hypothesis arrives there in
 * the project's own way (see hypothesis.ts). Then: the project itself, the decisions between opening
 * brackets, how it would be measured, what was learned, and the next project's disc, which flies into its page.
 * A bar along the bottom keeps your place (see Progress.tsx). Without motion the same sections simply follow each other.
 */
export function CaseStudy({ p, next }: { p: Project; next: Project }) {
  const root = useRef<HTMLDivElement>(null);
  const nextDisc = useRef<HTMLDivElement>(null);
  const arrived = useRef(false);
  const phone = usePhone();
  const hydrated = useHydrated();
  const o = overviews[p.slug];
  const col = columns(o.decisions.map((d) => d.shot));

  // The scroll scenes are measured in px, so a new window size builds them again at the same place on the page.
  const [size, setSize] = useState("");
  const place = useRef<number | null>(null);
  useEffect(() => {
    const now = () => (innerWidth < 768 ? `${innerWidth}` : `${innerWidth}x${innerHeight}`); // a phone's height changes with its address bar
    let was = now();
    let id = 0;
    const on = () => {
      if (now() === was) return;
      place.current ??= scrollY / document.documentElement.scrollHeight;
      clearTimeout(id);
      id = window.setTimeout(() => setSize((was = now())), 200);
    };
    addEventListener("resize", on);
    return () => {
      removeEventListener("resize", on);
      clearTimeout(id);
    };
  }, []);

  useGSAP(
    () => {
      if (!hydrated || reduced()) return;
      const q = gsap.utils.selector(root);
      const one = (sel: string) => q(sel)[0] as HTMLElement;
      const undo: (() => void)[] = [];
      const W = document.documentElement.clientWidth;
      const k = phone ? W / 390 : W / 1440;

      // ---- The first screen, pinned: brackets off, colour in, hypothesis said, then a moment to read it.
      const stage = one("[data-stage]");
      const panel = one("[data-panel]");
      gsap.set(panel, { position: "absolute", left: 0, right: 0, bottom: 0, height: "100svh" });
      const home = one("[data-disc-home]").getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      const cx = home.left + home.width / 2 - box.left;
      const cy = home.top + home.height / 2 - box.top;
      const R = Math.hypot(Math.max(cx, W - cx), Math.max(Math.abs(cy), box.height - cy));
      const foot = box.height - one("[data-bar]").offsetHeight; // everything here rests on the bar
      const small = phone ? 72 : 130 * (home.width / 480);
      const rest = phone ? { x: W - 16 - small / 2, y: foot - 24 - small / 2 } : { x: 20 * (home.width / 480) + small / 2, y: foot - 40 * (home.width / 480) - small / 2 };
      const said = hypothesis[p.slug]({ panel, text: one("[data-bet]"), phone, onRevert: (f) => undo.push(f) });
      const because = SplitText.create(q("[data-because]"), { type: "lines", mask: "lines" });
      const flood = gsap
        .timeline({ defaults: { ease: "none" } })
        .fromTo(panel, { clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R + 2}px at ${cx}px ${cy}px)`, duration: 1.6, ease: "power2.in" }, 0)
        .to(q("[data-brace-out='l']"), { x: -W * 0.35, rotate: -14, duration: 1, ease: "power2.in" }, 0.25)
        .to(q("[data-brace-out='r']"), { x: W * 0.35, rotate: 14, duration: 1, ease: "power2.in" }, 0.25)
        .to(q("[data-brace-out]"), { autoAlpha: 0, duration: 0.3 }, 0.9)
        .to(q("[data-leave]"), { y: -90 * k, autoAlpha: 0, duration: 0.7, stagger: 0.05, ease: "power2.in" }, 0)
        .to(q("[data-disc-home]"), { x: rest.x - cx, y: rest.y - cy, scale: small / home.width, rotate: -360, duration: 1.5, ease: "power3.inOut" }, 0.7)
        .from(q("[data-label]"), { yPercent: 110, duration: 0.5, ease: "power3.out" }, 1.5)
        .add(said.duration(1).timeScale(1 / 4.4), 1.5)
        .from(because.lines, { yPercent: 110, duration: 0.6, stagger: 0.12, ease: "power3.out" }, 5.3)
        .to({}, { duration: 1 }, 6.2);
      const pin = ScrollTrigger.create({ id: "case-pin", trigger: stage, start: "bottom bottom", end: () => `+=${innerHeight * (phone ? 3 : 3.6)}`, pin: true, scrub: 0.5, animation: flood, toggleClass: { targets: root.current!, className: "case-pinned" } });

      // ---- The project opens from a window to the full width of the page.
      const screen = one("[data-screen]");
      gsap.fromTo(screen, { clipPath: "inset(18% 32% 18% 32%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: screen, start: "top 95%", end: phone ? "bottom 80%" : "top top", scrub: true } });
      gsap.fromTo(screen.firstElementChild, { scale: 1.35 }, { scale: 1, ease: "none", scrollTrigger: { trigger: screen, start: "top 95%", end: phone ? "bottom 80%" : "top top", scrub: true } });

      // The bar takes the project's colour for as long as the page does.
      ScrollTrigger.create({ start: () => pin.start + (pin.end - pin.start) * (phone ? 0.185 : 0.215), endTrigger: one("[data-decisions]"), end: "top 40px", toggleClass: { targets: root.current!, className: "case-tint" } });

      // ---- Headings rise as they come into view.
      q("[data-rise-lines]").forEach((el) => {
        const t = SplitText.create(el, { type: "lines", mask: "lines" });
        gsap.from(t.lines, { yPercent: 110, duration: 1.1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
      });

      // ---- Each decision's picture is held shut by a pair of brackets, which the scroll pulls apart.
      q("[data-open]").forEach((el, i) => {
        const [l, r] = gsap.utils.toArray<HTMLElement>("[data-hold]", el);
        const shot = el.querySelector("[data-shot]")!;
        const w = el.clientWidth;
        const b = l.offsetWidth;
        gsap
          .timeline({ defaults: { ease: "none", duration: 1 }, scrollTrigger: { trigger: el, start: `top ${phone ? 92 : 96 - i * 8}%`, end: `top ${phone ? 45 : 40 - i * 8}%`, scrub: 0.4 } })
          .fromTo(shot, { clipPath: `inset(0px ${w / 2}px 0px ${w / 2}px)` }, { clipPath: "inset(0px 0px 0px 0px)" }, 0)
          .fromTo(shot.firstElementChild, { scale: 1.3 }, { scale: 1 }, 0)
          .set([l, r], { opacity: 1 }, 0)
          .fromTo(l, { x: w / 2 - b }, { x: -b * 0.35 }, 0)
          .fromTo(r, { x: -(w / 2 - b) }, { x: b * 0.35 }, 0)
          .to([l, r], { scaleX: 0, duration: 0.2 }, 0.8);
      });

      // ---- The disc rolls along the line above the measurements, turning exactly as far as it travels.
      const ball = one("[data-ball]");
      const run = ball.parentElement!.clientWidth - ball.offsetWidth - 20 * k;
      gsap.fromTo(ball, { x: -ball.offsetWidth * 2, rotate: 0 }, { x: run, rotate: ((run + ball.offsetWidth * 2) / (Math.PI * ball.offsetWidth)) * 360, ease: "none", scrollTrigger: { trigger: ball, start: "top 100%", end: "top 12%", scrub: 0.6 } });

      // ---- What was learned darkens word by word, at reading speed.
      const words = SplitText.create(q("[data-learned]"), { type: "words" });
      gsap.fromTo(words.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: q("[data-learned]")[0], start: "top 85%", end: "bottom 50%", scrub: 0.5 } });

      // ---- Next project: the rule draws, the name rises, the disc turns with the scroll.
      const nextTitle = SplitText.create(q("[data-next-title]"), { type: "chars", mask: "chars" });
      gsap
        .timeline({ defaults: { ease: "expo.out" }, scrollTrigger: { trigger: q("[data-next]")[0], start: "top 85%", once: true } })
        .from(q("[data-next] [data-rule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.4, ease: "expo.inOut" })
        .from(nextTitle.chars, { yPercent: 105, duration: 1.2, stagger: 0.035 }, 0.2)
        .from(q("[data-next] [data-up]"), { yPercent: 110, duration: 1, stagger: 0.06 }, 0.35)
        .from(nextDisc.current, { scale: 0, duration: 1.4 }, 0.1);
      gsap.to(q("[data-next-spin]"), { rotate: 180, ease: "none", scrollTrigger: { trigger: q("[data-next]")[0], start: "top bottom", end: "bottom top", scrub: 0.5 } });

      // ---- Arrival: the name rises letter by letter, the brackets slam onto the disc. Once per visit.
      let cancel = () => {};
      if (!arrived.current) {
        const flew = takeFlown(p.slug);
        const title = SplitText.create(q("[data-title]"), { type: "chars", mask: "chars" });
        const intro = SplitText.create(q("[data-lead]"), { type: "lines", mask: "lines" });
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        tl.from(title.chars, { yPercent: 105, rotate: 6, duration: 1.4, stagger: 0.045, transformOrigin: "0 100%" }, 0)
          .from(intro.lines, { yPercent: 110, duration: 1.1, stagger: 0.07 }, 0.25)
          .from(q("[data-first] [data-rise]"), { yPercent: 110, duration: 1, stagger: 0.03 }, 0.3)
          .from(q("[data-brace='l']"), { x: 260 * k, scaleY: 0.2, duration: 1.3, ease: "elastic.out(1, 0.55)" }, flew ? 0 : 0.35)
          .from(q("[data-brace='r']"), { x: -260 * k, scaleY: 0.2, duration: 1.3, ease: "elastic.out(1, 0.55)" }, flew ? 0 : 0.35)
          .from(q("[data-brace]"), { autoAlpha: 0, duration: 0.2 }, flew ? 0 : 0.35)
          .from(q("[data-pill]"), { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.5);
        if (!flew) tl.from(q("[data-disc]"), { scale: 0, rotate: -120, duration: 1.6, ease: "expo.out" }, 0.1);
        else {
          // The flying copy is still on its way: this disc waits under it and shows the moment it lands.
          gsap.set(q("[data-disc]"), { autoAlpha: 0 });
          tl.set(q("[data-disc]"), { autoAlpha: 1 }, 0);
        }
        tl.eventCallback("onComplete", () => void (arrived.current = true));
        cancel = onReveal(() => tl.play());
      }

      ScrollTrigger.refresh();
      if (place.current !== null) {
        const y = place.current * document.documentElement.scrollHeight;
        place.current = null;
        const lenis = getLenis();
        lenis?.resize();
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      }
      return () => {
        cancel();
        undo.forEach((f) => f());
      };
    },
    { scope: root, dependencies: [hydrated, phone, p.slug, size], revertOnUpdate: true },
  );

  /** Open the next project by flying its disc into the next page. */
  const goNext = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const r = nextDisc.current!.getBoundingClientRect();
    if (transition({ kind: "fly", href: `/work/${next.slug}`, slug: next.slug, from: { x: r.left, y: r.top, s: r.width }, grey: false })) e.preventDefault();
  };

  const disc = (
    <div data-disc-home className="absolute" style={phone ? { left: "50%", top: "calc(var(--m) * 150)", width: "calc(var(--m) * 300)", height: "calc(var(--m) * 300)", marginLeft: "calc(var(--m) * -150)" } : { left: X(820), top: Y(230), width: v(480), height: v(480) }}>
      <div data-disc className="size-full overflow-hidden rounded-full">
        <ProjectCircle slug={p.slug} className="size-full" />
      </div>
    </div>
  );
  const braces = phone ? (
    <>
      <div data-brace-out="l" className="absolute" style={{ left: "calc(50% - var(--m) * 190)", top: "calc(var(--m) * 120)", width: "calc(var(--m) * 61)", height: "calc(var(--m) * 360)" }}>
        <div data-brace="l" className="size-full">
          <Brace side="l" className="size-full" />
        </div>
      </div>
      <div data-brace-out="r" className="absolute" style={{ left: "calc(50% + var(--m) * 129)", top: "calc(var(--m) * 120)", width: "calc(var(--m) * 61)", height: "calc(var(--m) * 360)" }}>
        <div data-brace="r" className="size-full">
          <Brace side="r" className="size-full" />
        </div>
      </div>
    </>
  ) : (
    <>
      <div data-brace-out="l" className="absolute" style={{ left: X(705), top: Y(190), width: v(95), height: v(560) }}>
        <div data-brace="l" className="size-full">
          <Brace side="l" className="size-full" />
        </div>
      </div>
      <div data-brace-out="r" className="absolute" style={{ left: X(1320), top: Y(190), width: v(95), height: v(560) }}>
        <div data-brace="r" className="size-full">
          <Brace side="r" className="size-full" />
        </div>
      </div>
    </>
  );

  return (
    <div ref={root} className="case bg-white" style={{ "--tint": p.color, "--tint-ink": p.circleInk } as CSSProperties}>
      <Nav current="work" />
      <Progress phone={phone} />
      <main>
        {/* ---------------- The first screen, and the hypothesis that opens behind it */}
        <div data-stage className="relative overflow-clip">
        <section data-first aria-label={p.title} className="pointer-events-none relative z-10 *:pointer-events-auto" style={{ height: phone ? "auto" : "100svh", minHeight: phone ? "100svh" : 560 }}>
          {disc}
          {braces}
          {phone ? (
            <div className="relative flex min-h-svh flex-col" style={{ padding: "calc(var(--m) * 492) 16px calc(20px + var(--bar))" }}>
              <div data-leave className="absolute" style={{ left: 12, top: 56 }}>
                <h1 data-title className="whitespace-nowrap font-bold leading-none tracking-[-0.045em]" style={{ fontSize: titleSize(p.title, true) }}>
                  {p.title}
                </h1>
              </div>
              <div data-leave className="flex flex-1 flex-col">
              <p data-lead className="leading-[1.4]" style={{ fontSize: 15 }}>
                {p.intro}
              </p>
              <p className="mt-6 font-bold tracking-[-0.03em]" style={{ fontSize: 32 }}>
                <span className="mask">
                  <span data-rise>{p.number}</span>
                </span>
              </p>
              <p style={{ fontSize: 14 }}>
                <span className="mask">
                  <span data-rise>{p.numberCaption}</span>
                </span>
              </p>
              <a data-pill href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="pill pill-solid mt-6" style={{ fontSize: 15 }}>
                Visit the site
              </a>
              <TLink href={`/work/${next.slug}`} label={next.title} className="mt-8 self-start font-bold" style={{ fontSize: 15 }}>
                <span className="mask">
                  <span data-rise>Next: {next.title}</span>
                </span>
              </TLink>
              </div>
            </div>
          ) : (
            <>
              <div data-leave className="absolute" style={{ left: v(20), top: Y(96), width: v(640) }}>
                <h1 data-title className="whitespace-nowrap font-bold leading-none tracking-[-0.045em]" style={{ fontSize: titleSize(p.title, false), marginLeft: v(-6) }}>
                  {p.title}
                </h1>
              </div>
              <div data-leave className="absolute" style={{ left: v(20), top: Y(330), width: v(440) }}>
                <p data-lead className="leading-[1.4]" style={{ fontSize: "max(15px, calc(var(--v) * 18))" }}>
                  {p.intro}
                </p>
                <div className="flex font-bold" style={{ gap: v(28), marginTop: v(32), fontSize: "max(14px, calc(var(--v) * 16))" }}>
                  <button type="button" onClick={() => goToPart(1)} className="u-draw">
                    <span className="mask">
                      <span data-rise className="flex! items-center gap-2">
                        Scroll to read <Down />
                      </span>
                    </span>
                  </button>
                  <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" data-cursor="visit" className="u-draw">
                    <span className="mask">
                      <span data-rise>Visit the site</span>
                    </span>
                  </a>
                </div>
              </div>
              <TLink href={`/work/${next.slug}`} label={next.title} data-leave className="t-small u-draw absolute font-bold" style={{ right: v(20), bottom: v(20) }}>
                <span className="mask">
                  <span data-rise>Next: {next.title}</span>
                </span>
              </TLink>
            </>
          )}
        </section>

        <section data-panel data-part aria-label="Hypothesis" className="relative overflow-clip" style={{ minHeight: "100svh", background: "var(--tint)", color: "var(--tint-ink)" }}>
          <div data-face className="flex min-h-svh flex-col" style={phone ? { padding: "76px 16px calc(28px + var(--bar))" } : { padding: `${v(96)} ${v(20)} calc(${v(48)} + var(--bar))` }}>
            <h2 className="mask font-bold tracking-[-0.03em]" style={{ fontSize: phone ? 20 : "max(20px, calc(var(--v) * 28))" }}>
              <span data-label>My hypothesis</span>
            </h2>
            <p data-bet className="relative font-bold leading-[1.04] tracking-[-0.045em]" style={phone ? { marginTop: 20, fontSize: "min(40px, 10.4vw, 5.6svh)" } : { marginTop: v(64), marginLeft: v(-4), maxWidth: v(1360), fontSize: v(88) }}>
              {o.hypothesis}
            </p>
            <p data-because className="mt-auto leading-[1.45]" style={phone ? { fontSize: 15, maxWidth: "calc(100% - 96px)" } : { marginLeft: `calc(50% + ${v(40)})`, maxWidth: v(560), fontSize: "max(16px, calc(var(--v) * 20))" }}>
              {o.because}
            </p>
          </div>
        </section>
        </div>

        {/* ---------------- The project itself */}
        <section data-part aria-label={`${p.title}, the site`} style={{ background: "var(--tint)" }}>
          <div data-screen className="relative w-full overflow-hidden" style={{ aspectRatio: "16 / 10", maxHeight: "100svh" }}>
            <Image src={o.screen} alt={`The opening screen of ${p.title}`} fill loading="eager" sizes="100vw" className="object-cover object-top" />
          </div>
        </section>

        {/* ---------------- The decisions */}
        <section data-decisions data-part style={{ padding: phone ? "80px 16px 0" : `${v(120)} ${v(20)} 0` }}>
          <h2 data-rise-lines className="case-h2">
            Decisions that supported it
          </h2>
          <div className={phone ? "" : "grid grid-rows-[auto_auto_auto]"} style={phone ? undefined : { gridTemplateColumns: `${col.first}fr ${col.second}fr`, columnGap: v(24), marginTop: v(64) }}>
            {o.decisions.map((d, i) => (
              <article key={d.title} className={phone ? "mt-12" : "row-span-3 grid grid-rows-subgrid"}>
                <h3 data-rise-lines className="font-bold leading-[1.12] tracking-[-0.03em]" style={{ fontSize: phone ? 26 : "max(22px, calc(var(--v) * 32))" }}>
                  {d.title}
                </h3>
                <p className="case-body" style={phone ? { marginTop: 10 } : { marginTop: v(14), maxWidth: v(540) }}>
                  {d.text}
                </p>
                <div
                  data-open
                  className="relative"
                  style={
                    phone
                      ? { marginTop: 24, aspectRatio: Math.max(0.85, d.shot.w / d.shot.h) }
                      : { marginTop: v(40), aspectRatio: i === 0 ? `${col.first} / ${col.height}` : undefined }
                  }
                >
                  <div data-shot className="absolute inset-0 overflow-hidden">
                    <Image src={d.shot.src} alt={d.shot.alt} fill sizes={phone ? "100vw" : "66vw"} className="object-cover object-left-top" />
                  </div>
                  <div data-hold aria-hidden className="absolute inset-y-0 left-0 origin-left opacity-0" style={{ width: phone ? 40 : v(76) }}>
                    <Brace side="l" className="size-full" />
                  </div>
                  <div data-hold aria-hidden className="absolute inset-y-0 right-0 origin-right opacity-0" style={{ width: phone ? 40 : v(76) }}>
                    <Brace side="r" className="size-full" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ---------------- Measuring it */}
        <section data-part style={{ paddingTop: phone ? 88 : v(130) }}>
          <div className="relative overflow-x-clip" aria-hidden>
            <div data-ball className="overflow-hidden rounded-full" style={{ width: phone ? 56 : v(104), height: phone ? 56 : v(104) }}>
              <ProjectCircle slug={p.slug} className="size-full" />
            </div>
            <div className="h-px bg-black" />
          </div>
          <div className={phone ? "" : "grid grid-cols-2"} style={{ padding: phone ? "40px 16px 0" : `${v(64)} ${v(20)} 0` }}>
            <h2 data-rise-lines className="case-h2">
              How I would measure it
            </h2>
            <div style={phone ? { marginTop: 20 } : { paddingLeft: v(40) }}>
              <p data-rise-lines className="font-bold leading-[1.28] tracking-[-0.02em]" style={{ fontSize: phone ? 21 : "max(20px, calc(var(--v) * 30))", maxWidth: phone ? undefined : v(620) }}>
                {o.measure.test}
              </p>
              <dl className="grid grid-cols-2" style={{ marginTop: phone ? 32 : v(56), columnGap: phone ? 20 : v(40) }}>
                {[
                  ["It works if", o.measure.works],
                  ["I would rethink it if", o.measure.rethink],
                ].map(([t, d]) => (
                  <div key={t}>
                    <dt className="font-bold leading-tight" style={{ fontSize: phone ? 16 : "max(16px, calc(var(--v) * 20))" }}>
                      {t}
                    </dt>
                    <dd data-rise-lines className="case-body mt-2">
                      {d}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* ---------------- What was learned */}
        <section data-part className={phone ? "" : "grid grid-cols-2"} style={{ padding: phone ? "88px 16px 96px" : `${v(150)} ${v(20)} ${v(160)}` }}>
          <h2 data-rise-lines className="case-h2">
            What I learned
          </h2>
          <p data-learned className="font-bold leading-[1.12] tracking-[-0.035em]" style={phone ? { marginTop: 20, fontSize: 30 } : { paddingLeft: v(40), fontSize: "max(28px, calc(var(--v) * 46))" }}>
            {o.learned}
          </p>
        </section>

        {/* ---------------- Next project */}
        <section data-next aria-label="Next project" className="relative" style={phone ? { padding: "0 16px calc(32px + var(--bar))" } : { padding: `0 ${v(20)} calc(${v(48)} + var(--bar))` }}>
          <div data-rule className="h-px bg-black/20" />
          <a href={`/work/${next.slug}`} onClick={goNext} data-cursor="next" className="group relative block" style={phone ? { paddingTop: 28 } : { display: "grid", gridTemplateColumns: `${v(230)} ${v(840)} 1fr`, paddingTop: v(40) }}>
            <div data-next-spin className="relative" style={{ width: phone ? 120 : v(200), height: phone ? 120 : v(200) }}>
              <div className="size-full transition-transform duration-700 ease-arrive group-hover:scale-[1.06]">
                <div ref={nextDisc} className="size-full overflow-hidden rounded-full">
                  <ProjectCircle slug={next.slug} className="size-full" />
                </div>
              </div>
            </div>
            <div style={phone ? { marginTop: 20 } : { paddingTop: v(12) }}>
              <p className="t-grey t-small mask">
                <span data-up>Next project</span>
              </p>
              <p data-next-title className="font-bold leading-none tracking-[-0.045em] transition-transform duration-700 ease-arrive group-hover:translate-x-[0.12em]" style={{ fontSize: phone ? "min(56px, calc((100vw - 32px) / " + ems(next.title).toFixed(2) + "))" : v(Math.min(96, 800 / ems(next.title))), marginTop: phone ? 6 : v(8) }}>
                {next.title}
              </p>
            </div>
            <div style={phone ? { marginTop: 16 } : { paddingTop: v(50) }}>
              <p className="mask leading-[1.4]" style={{ fontSize: phone ? 14 : "max(13px, calc(var(--v) * 15))" }}>
                <span data-up>{overviews[next.slug].hypothesis}</span>
              </p>
            </div>
          </a>
          <div className="t-small mt-16 flex justify-between">
            <TLink href="/" label="Work" className="u-draw font-bold">
              Back to all work
            </TLink>
            <span>© 2026 marn</span>
          </div>
        </section>
      </main>
    </div>
  );
}
