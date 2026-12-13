"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Image from "next/image";
import { useRef, type MouseEvent } from "react";
import { Brace } from "@/components/home/Home";
import { ProjectCircle } from "@/components/ProjectCircle";
import { Nav } from "@/components/site/Nav";
import { onReveal, takeFlown, TLink, transition } from "@/components/site/Transition";
import type { Project } from "@/data/projects";
import { useHydrated, usePhone } from "@/lib/phone";
import { scrollToId } from "@/lib/scrollTarget";
import { reduced, v } from "@/lib/site";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const X = (x: number) => `calc(50% + ${v(x - 720)})`; // Figma x, kept to the centre line
const Y = (y: number) => `calc(50% + ${v(y - 450)})`; // Figma y, kept to the middle of the first screen

/** The name's width in em, letter by letter (Schibsted Grotesk Bold, tracked -4.5%). */
const ems = (name: string) => [...name].reduce((w, c) => w + (/[mwMW]/.test(c) ? 0.8 : /[iljtfrI ]/.test(c) ? 0.3 : /[A-Z]/.test(c) ? 0.62 : 0.52), 0);
/** One size per name so it stays on one line beside the disc (desktop) or across the phone. */
const titleSize = (name: string, phone: boolean) =>
  phone ? `min(84px, calc((100vw - 40px) / ${ems(name).toFixed(2)}))` : v(Math.min(200, 650 / ems(name)));

/**
 * Frames 06-07 (desktop) and 12 (phone). The first screen is the project's name and its disc between
 * brackets; the brackets slam shut on arrival and part as the page scrolls into the story. The story reads
 * itself in word by word, the close-ups open from their bottom edge, and the next project's disc turns
 * with the scroll and flies into its own page when clicked.
 */
export function CaseStudy({ p, next }: { p: Project; next: Project }) {
  const root = useRef<HTMLDivElement>(null);
  const nextDisc = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const shotH = Math.min(350, (680 - 16) / p.closeUps.reduce((s, c) => s + c.w / c.h, 0));
  const hydrated = useHydrated();

  useGSAP(
    () => {
      if (!hydrated) return;
      const q = gsap.utils.selector(root);
      if (reduced()) return;
      const flew = takeFlown(p.slug);
      const title = SplitText.create(q("[data-title]"), { type: "chars", mask: "chars" });
      const intro = SplitText.create(q("[data-lead]"), { type: "lines", mask: "lines" });

      // ---- Arrival: the name rises letter by letter, the brackets slam onto the disc.
      const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
      tl.from(title.chars, { yPercent: 105, rotate: 6, duration: 1.4, stagger: 0.045, transformOrigin: "0 100%" }, 0)
        .from(intro.lines, { yPercent: 110, duration: 1.1, stagger: 0.07 }, 0.25)
        .from(q("[data-rise]"), { yPercent: 110, duration: 1, stagger: 0.03 }, 0.3)
        .from(q("[data-brace='l']"), { x: () => (phone ? 90 : 260) * (innerWidth / (phone ? 390 : 1440)), scaleY: 0.2, duration: 1.3, ease: "elastic.out(1, 0.55)" }, flew ? 0 : 0.35)
        .from(q("[data-brace='r']"), { x: () => -(phone ? 90 : 260) * (innerWidth / (phone ? 390 : 1440)), scaleY: 0.2, duration: 1.3, ease: "elastic.out(1, 0.55)" }, flew ? 0 : 0.35)
        .from(q("[data-brace]"), { autoAlpha: 0, duration: 0.2 }, flew ? 0 : 0.35)
        .from(q("[data-pill]"), { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.5);
      if (!flew) tl.from(q("[data-disc]"), { scale: 0, rotate: -120, duration: 1.6, ease: "expo.out" }, 0.1);
      else {
        // The flying copy is still on its way: this disc waits under it and shows the moment it lands.
        gsap.set(q("[data-disc]"), { autoAlpha: 0 });
        tl.set(q("[data-disc]"), { autoAlpha: 1 }, 0);
      }
      const cancel = onReveal(() => tl.play());

      // ---- The first screen leaves: the brackets part and the disc turns away as the story comes up.
      const first = q("[data-first]")[0];
      gsap
        .timeline({ scrollTrigger: { trigger: first, start: "top top", end: "bottom top", scrub: 0.6 } })
        .to(q("[data-brace='l']"), { xPercent: -60, ease: "none" }, 0)
        .to(q("[data-brace='r']"), { xPercent: 60, ease: "none" }, 0)
        .to(q("[data-disc]"), { rotate: 50, scale: 0.86, ease: "none" }, 0);

      // ---- The story: the heading rises, the text darkens word by word with the scroll.
      const why = SplitText.create(q("[data-why]"), { type: "lines", mask: "lines" });
      gsap.from(why.lines, { yPercent: 110, duration: 1.1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: q("[data-why]")[0], start: "top 85%", once: true } });
      const words = SplitText.create(q("[data-story]"), { type: "words" });
      gsap.fromTo(words.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: q("[data-story]")[0], start: "top 80%", end: "bottom 45%", scrub: 0.5 } });

      // The close-ups open upward out of their frames, and settle from a slight zoom.
      q("[data-shot]").forEach((el, i) => {
        gsap.fromTo(el, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.4, delay: i * 0.12, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        gsap.fromTo(el.querySelector("img"), { scale: 1.25 }, { scale: 1, duration: 1.8, delay: i * 0.12, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
      });

      // ---- Next project: the rule draws, the name rises, the disc turns with the scroll.
      const nextTitle = SplitText.create(q("[data-next-title]"), { type: "chars", mask: "chars" });
      gsap
        .timeline({ defaults: { ease: "expo.out" }, scrollTrigger: { trigger: q("[data-next]")[0], start: "top 85%", once: true } })
        .from(q("[data-next] [data-rule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.4, ease: "expo.inOut" })
        .from(nextTitle.chars, { yPercent: 105, duration: 1.2, stagger: 0.035 }, 0.2)
        .from(q("[data-next] [data-up]"), { yPercent: 110, duration: 1, stagger: 0.06 }, 0.35)
        .from(nextDisc.current, { scale: 0, duration: 1.4 }, 0.1);
      gsap.to(q("[data-next-spin]"), { rotate: 180, ease: "none", scrollTrigger: { trigger: q("[data-next]")[0], start: "top bottom", end: "bottom top", scrub: 0.5 } });

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      return () => cancel();
    },
    { scope: root, dependencies: [hydrated, phone, p.slug] },
  );

  /** Open the next project by flying its disc into the next page. */
  const goNext = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const r = nextDisc.current!.getBoundingClientRect();
    if (transition({ kind: "fly", href: `/work/${next.slug}`, slug: next.slug, from: { x: r.left, y: r.top, s: r.width }, grey: false })) e.preventDefault();
  };
  const story = (e: MouseEvent) => {
    e.preventDefault();
    scrollToId("story");
  };

  const disc = (
    <div className="absolute" style={phone ? { left: "50%", top: "calc(var(--m) * 150)", width: "calc(var(--m) * 300)", height: "calc(var(--m) * 300)", translate: "-50% 0" } : { left: X(820), top: Y(230), width: v(480), height: v(480) }}>
      <div data-disc className="size-full overflow-hidden rounded-full">
        <ProjectCircle slug={p.slug} className="size-full" />
      </div>
    </div>
  );
  const braces = phone ? (
    <>
      <div data-brace="l" className="absolute" style={{ left: "calc(50% - var(--m) * 190)", top: "calc(var(--m) * 120)", width: "calc(var(--m) * 61)", height: "calc(var(--m) * 360)" }}>
        <Brace side="l" className="size-full" />
      </div>
      <div data-brace="r" className="absolute" style={{ left: "calc(50% + var(--m) * 129)", top: "calc(var(--m) * 120)", width: "calc(var(--m) * 61)", height: "calc(var(--m) * 360)" }}>
        <Brace side="r" className="size-full" />
      </div>
    </>
  ) : (
    <>
      <div data-brace="l" className="absolute" style={{ left: X(705), top: Y(190), width: v(95), height: v(560) }}>
        <Brace side="l" className="size-full" />
      </div>
      <div data-brace="r" className="absolute" style={{ left: X(1320), top: Y(190), width: v(95), height: v(560) }}>
        <Brace side="r" className="size-full" />
      </div>
    </>
  );

  return (
    <div ref={root} className="bg-white">
      <Nav current="work" />
      <main>
        {/* ---------------- The first screen */}
        <section data-first aria-label={p.title} className="relative overflow-x-clip" style={{ height: phone ? "auto" : "100svh", minHeight: phone ? "100svh" : 560 }}>
          {disc}
          {braces}
          {phone ? (
            <div className="relative flex min-h-svh flex-col" style={{ padding: "calc(var(--m) * 492) 16px 20px" }}>
              <h1 data-title className="absolute whitespace-nowrap font-bold leading-none tracking-[-0.045em]" style={{ fontSize: titleSize(p.title, true), left: 12, top: 56 }}>
                {p.title}
              </h1>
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
              <a data-pill href="#story" onClick={story} className="pill pill-line mt-3" style={{ fontSize: 15 }}>
                Read the story
              </a>
              <TLink href={`/work/${next.slug}`} label={next.title} className="mt-8 self-start font-bold" style={{ fontSize: 15 }}>
                <span className="mask">
                  <span data-rise>Next: {next.title}</span>
                </span>
              </TLink>
            </div>
          ) : (
            <>
              <div className="absolute" style={{ left: v(20), top: Y(96), width: v(640) }}>
                <h1 data-title className="whitespace-nowrap font-bold leading-none tracking-[-0.045em]" style={{ fontSize: titleSize(p.title, false), marginLeft: v(-6) }}>
                  {p.title}
                </h1>
              </div>
              <p data-lead className="absolute leading-[1.4]" style={{ left: v(20), top: Y(330), width: v(440), fontSize: "max(15px, calc(var(--v) * 18))" }}>
                {p.intro}
              </p>
              <p className="t-small absolute flex font-bold" style={{ left: v(20), top: Y(470), gap: v(24) }}>
                <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" data-cursor="visit" className="u-draw">
                  <span className="mask">
                    <span data-rise>Visit the site</span>
                  </span>
                </a>
                <a href="#story" onClick={story} data-cursor="read" className="u-draw">
                  <span className="mask">
                    <span data-rise>Read the story</span>
                  </span>
                </a>
              </p>
              <TLink href="/" label="Work" className="t-small u-draw absolute font-bold" style={{ left: v(20), bottom: v(20) }}>
                <span className="mask">
                  <span data-rise>Back to all work</span>
                </span>
              </TLink>
              <TLink href={`/work/${next.slug}`} label={next.title} className="t-small u-draw absolute font-bold" style={{ right: v(20), bottom: v(20) }}>
                <span className="mask">
                  <span data-rise>Next: {next.title}</span>
                </span>
              </TLink>
            </>
          )}
        </section>

        {/* ---------------- The story */}
        <section id="story" aria-label="Story" className={phone ? "px-4 pb-10 pt-16" : "grid"} style={phone ? undefined : { gridTemplateColumns: `${v(520)} 1fr`, columnGap: v(200), padding: `${v(110)} ${v(20)} ${v(96)}` }}>
          <div>
            <h2 data-why className="font-bold leading-[1.08] tracking-[-0.03em]" style={{ fontSize: phone ? 28 : "max(28px, calc(var(--v) * 40))" }}>
              {p.why}
            </h2>
            <p data-story className="leading-[1.5]" style={{ marginTop: phone ? 16 : v(22), fontSize: phone ? 15 : "max(15px, calc(var(--v) * 17))" }}>
              {p.story}
            </p>
            {p.note && (
              <p className="t-grey mt-5" style={{ fontSize: phone ? 13 : "max(12px, calc(var(--v) * 13))" }}>
                {p.note}
              </p>
            )}
          </div>
          <div className={phone ? "mt-8 flex flex-col gap-3" : "flex items-start"} style={phone ? undefined : { gap: v(16) }}>
            {p.closeUps.map((c, i) => (
              <figure key={c.src} data-shot className="relative overflow-hidden bg-black/5" style={phone ? { aspectRatio: `${c.w} / ${c.h}` } : { width: v(shotH * (c.w / c.h)), height: v(shotH), flex: "none" }}>
                <Image src={c.src} alt={`${p.title}, close-up ${i + 1}`} fill loading="eager" sizes={phone ? "100vw" : "600px"} quality={90} className="object-cover" />
              </figure>
            ))}
          </div>
        </section>

        {/* ---------------- Next project */}
        <section data-next aria-label="Next project" className="relative" style={phone ? { padding: "0 16px 32px" } : { padding: `0 ${v(20)} ${v(64)}` }}>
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
                <span data-up>{next.summary}</span>
              </p>
              <p className="t-small mask mt-6 font-bold">
                <span data-up>
                  Next <span className="inline-block transition-transform duration-500 ease-arrive group-hover:translate-x-2">→</span>
                </span>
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
