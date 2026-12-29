"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Nav } from "@/components/site/Nav";
import { Switch } from "@/components/site/Switch";
import { isCovering, onReveal } from "@/components/site/Transition";
import { useManilaTime } from "@/lib/site";
import { Action, Art, BAND_H, bandX, CONTROLS, CROP, Field, Horizon, Meter, PHONE_U, S, SKILLS, WAVE_W } from "@/components/sections/Skills";
import { SkillBranches } from "@/components/skills/SkillBranches";
import { SkillChips } from "@/components/skills/SkillChips";
import { SkillLines } from "@/components/skills/SkillLines";
import { SkillVector } from "@/components/skills/SkillVector";
import { SkillWave } from "@/components/skills/SkillWave";
import { contactEmail } from "@/data/projects";
import { ARRIVE } from "@/lib/ease";
import { m, usePhone } from "@/lib/phone";
import { scrollToId } from "@/lib/scrollTarget";
import { at, u } from "@/lib/stage";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const STATEMENT = "I design and build software, websites and mobile apps end to end, from UX research to finished UI and the code that backs it.";
const PLAYS = [
  { label: "Warm-up", title: ["Skill", "sets"], text: "Here are four areas I focus on. Feel free to mess around!", hint: "slide" },
  ...SKILLS.map((s, i) => ({
    label: `What I do · 0${i + 1} / 04`,
    title: s.title,
    text: s.text,
    hint: ["drop · drag · throw", "drag the anchors", "type an idea", "type · slide · save"][i],
  })),
];
const LINKS = [
  { label: "GitHub", href: "https://github.com/marnggo" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/marione-galman/" },
];
const NAV = 64; // the fixed bar's height, px
const small: CSSProperties = { fontSize: "max(13px, calc(var(--u) * 15))" };

// Module state: a client-side return to /about skips the curtain and only plays the type.
let curtainPlayed = false;

/** One jump to a playground, smooth through Lenis. */
function jump(e: MouseEvent, id: string) {
  e.preventDefault();
  history.replaceState(null, "", `#${id}`);
  scrollToId(id);
}

/**
 * About: the statement and the four things I do, then one screen per playground from the old Skill sets.
 * Motion is one story told with the site's horizon: on load a line draws across black and the dark parts
 * along it; on scroll each section's horizon draws in with the scroll and its drawing opens out of that line.
 */
export function About({ className }: { className: string }) {
  const root = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const time = useManilaTime();

  const [length, setLength] = useState(140);
  const [amp, setAmp] = useState(60);
  const [draft, setDraft] = useState("");
  const addWord = useRef<((word: string) => void) | null>(null);
  const resetShape = useRef<(() => void) | null>(null);
  const [idea, setIdea] = useState("IDEA");
  const [poster, setPoster] = useState("M");
  const [lines, setLines] = useState(35);
  const [weight, setWeight] = useState(5);
  const savePoster = useRef<(() => void) | null>(null);

  const drop = () => {
    const w = draft.trim();
    if (!w) return;
    addWord.current?.(w);
    setDraft("");
  };

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // ---- Load: the curtain, then the first screen sets itself. ----
      const intro = gsap.timeline({ paused: true, defaults: { ease: ARRIVE } });
      const cancel = onReveal(() => intro.play());
      const statement = SplitText.create(q("[data-statement]"), { type: "lines", mask: "lines" });
      const curtain = q("[data-intro]")[0] as HTMLElement;
      if (curtainPlayed || isCovering()) gsap.set(curtain, { display: "none" });
      else {
        document.documentElement.style.overflow = "hidden";
        intro
          .from(q("[data-intro-word]"), { yPercent: 110, duration: 0.9, stagger: 0.08 }, 0.1)
          .fromTo(q("[data-intro-line]"), { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "expo.inOut" }, 0.15)
          .to(q("[data-intro-word]"), { yPercent: -110, duration: 0.6, stagger: 0.05, ease: "expo.in" }, 1.05)
          .to(q("[data-intro-line]"), { scaleY: 0, duration: 0.5, ease: "expo.in" }, 1.45)
          .to(q("[data-intro-top]"), { yPercent: -100, duration: 1.2, ease: "expo.inOut" }, 1.5)
          .to(q("[data-intro-bot]"), { yPercent: 100, duration: 1.2, ease: "expo.inOut" }, 1.5)
          .from(q("[data-page]"), { scale: 1.06, duration: 1.6, ease: "expo.out", transformOrigin: "50% 40%" }, 1.5)
          .add(() => {
            curtainPlayed = true; // here, not at the start: Strict Mode runs this effect twice in dev
            curtain.style.display = "none";
            document.documentElement.style.overflow = "";
          }, 2.7);
      }
      const t = curtain.style.display === "none" ? 0.05 : 2.0;
      intro
        .from(statement.lines, { yPercent: 110, rotate: 2, duration: 1.3, stagger: 0.09, transformOrigin: "0 100%" }, t)
        .from(q("[data-rise]"), { yPercent: 110, duration: 1, stagger: 0.05 }, t + 0.1)
        .from(q("[data-rule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.4, stagger: 0.12, ease: "expo.inOut" }, t + 0.3)
        .from(q("[data-col] > *"), { yPercent: 60, autoAlpha: 0, duration: 1, stagger: 0.05 }, t + 0.55)
        .from(q("[data-cue]"), { autoAlpha: 0, y: 12, duration: 0.8 }, t + 1.1)
        .add(() => {
          statement.revert(); // back to plain text, so it reflows on resize
          ScrollTrigger.refresh(); // the masks changed the height; triggers below must not be left stale
        });

      // ---- Scroll: each playground's horizon draws in with the scroll and its drawing opens out of the line. ----
      q("[data-play]").forEach((sec) => {
        const s = gsap.utils.selector(sec);
        const band = s("[data-band]")[0];
        gsap.fromTo(s("[data-hz]"), { clipPath: "inset(0 100% 0 0)" }, {
          clipPath: "inset(0 0% 0 0)",
          ease: "none",
          scrollTrigger: { trigger: band, start: "top 95%", end: "center 75%", scrub: 0.8 },
        });
        gsap.fromTo(s("[data-art]"), { clipPath: "inset(50% 0 50% 0)", scale: 0.96 }, {
          clipPath: "inset(0% 0 0% 0)",
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: band, start: "top 85%", end: "center 68%", scrub: 0.8 },
        });

        const title = SplitText.create(s("h2"), { type: "lines,chars", mask: "lines" });
        const text = SplitText.create(s("[data-text]"), { type: "lines", mask: "lines" });
        gsap
          .timeline({ defaults: { ease: ARRIVE }, scrollTrigger: { trigger: sec, start: "top 70%", once: true } })
          .from(s("[data-row]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.4, ease: "expo.inOut" }, 0)
          .from(s("[data-label]"), { yPercent: 100, autoAlpha: 0, duration: 0.8 }, 0.1)
          .from(title.chars, { yPercent: 105, duration: 1.1, stagger: 0.022 }, 0.15)
          .from(text.lines, { yPercent: 110, duration: 1, stagger: 0.08 }, 0.45)
          .from(s("[data-pill]"), { scale: 0, autoAlpha: 0, duration: 0.7, transformOrigin: "100% 50%" }, 0.6)
          .from(s("[data-controls] > *"), { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.7)
          .add(() => {
            text.revert();
            ScrollTrigger.refresh();
          });
      });

      // ---- The closing row draws itself in like the first screen's. ----
      gsap
        .timeline({ defaults: { ease: ARRIVE }, scrollTrigger: { trigger: q("[data-end]")[0], start: "top bottom", once: true } })
        .from(q("[data-end] [data-endrule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.4, ease: "expo.inOut" })
        .from(q("[data-end] [data-endcol]"), { yPercent: 60, autoAlpha: 0, duration: 1, stagger: 0.06 }, 0.25);

      // The web font changes line breaks; measure again once it is in.
      document.fonts.ready.then(() => ScrollTrigger.refresh());
      return () => {
        cancel();
        document.documentElement.style.overflow = "";
      };
    },
    { scope: root, dependencies: [phone], revertOnUpdate: true },
  );

  const controls = (k: number): ReactNode => {
    const two = (a: ReactNode, b: ReactNode, fit = false) => (
      <div className="grid" style={{ columnGap: u(40), gridTemplateColumns: phone && fit ? "1fr auto" : "1fr 1fr" }}>
        {a}
        {b}
      </div>
    );
    if (k === 0)
      return two(
        <Meter label="Wavelength" value={length} min={40} max={400} unit="px" onChange={setLength} />,
        <Meter label="Amplitude" value={amp} min={0} max={120} unit="px" onChange={setAmp} />,
      );
    if (k === 1)
      return two(
        <Field label="Drop a word in the braces" value={draft} max={16} onChange={setDraft} onEnter={drop} />,
        <div className="self-end">
          <Action onClick={drop} cursor="drop">
            Drop it
          </Action>
        </div>,
        true,
      );
    if (k === 2)
      return (
        <div>
          <Action onClick={() => resetShape.current?.()} cursor="reset">
            Reset the circle
          </Action>
        </div>
      );
    if (k === 3) return two(<Field label="Your idea" value={idea} max={10} onChange={setIdea} />, null);
    return (
      <>
        {two(
          <Field label="Word on the poster" value={poster} max={10} onChange={setPoster} />,
          <div className="self-end">
            <Action onClick={() => savePoster.current?.()} cursor="save">
              Save poster
            </Action>
          </div>,
          true,
        )}
        {two(
          <Meter label="Lines" value={lines} min={6} max={35} unit="" onChange={setLines} />,
          <Meter label="Weight" value={weight} min={1} max={10} unit="px" onChange={setWeight} />,
        )}
      </>
    );
  };

  const art = (k: number): ReactNode => {
    if (k === 0) return <SkillWave length={length} amp={amp} y={BAND_H / 2} />;
    const skill = SKILLS[k - 1];
    const drawing = [
      <div key="se">
        <Art src="/figma/se-brace-open.svg" style={at({ lr: 686, cy: 166, w: 158, h: 692 })} />
        <Art src="/figma/se-brace-close.svg" style={at({ lr: 1186, cy: 166, w: 144.699, h: 692 })} />
        <Art src="/figma/se-brace-tip.svg" style={at({ lr: 1316, cy: 498, w: 28, h: 28 })} />
        <SkillChips addRef={addWord} />
      </div>,
      <SkillVector key="de" resetRef={resetShape} />,
      <SkillBranches key="ai" idea={idea.trim().toUpperCase()} />,
      <SkillLines key="gd" word={poster} count={lines} weight={weight} saveRef={savePoster} />,
    ][k - 1];
    return (
      <section
        aria-label={skill.title.join(" ")}
        data-cursor={skill.cursor}
        className="absolute right-0"
        style={{ top: u(-CROP[0] * S), width: u(1440), height: u(1024), transform: `scale(${S})`, transformOrigin: "top right" }}
      >
        {drawing}
      </section>
    );
  };

  const horizons = (k: number) =>
    k === 0 ? <Horizon left="0px" right={`calc(100% - ${u(WAVE_W)})`} /> : SKILLS[k - 1].rules.map(([a, b]) => <Horizon key={a} left={bandX(a)} right={bandX(b)} />);

  return (
    <div ref={root} className={`about ${className} bg-white text-black`}>
      {/* The curtain: a line draws across black, then the dark parts along it. */}
      <div data-intro aria-hidden className="intro">
        <div data-intro-top className="absolute inset-x-0 top-0 h-1/2 bg-black" />
        <div data-intro-bot className="absolute inset-x-0 bottom-0 h-1/2 bg-black" />
        <div className="absolute inset-x-0 flex justify-between overflow-hidden text-white" style={{ bottom: "calc(50% + 10px)", padding: `0 ${phone ? m(16) : u(20)}`, ...small }}>
          <span data-intro-word className="block">marn</span>
          <span data-intro-word className="block">About</span>
          <span data-intro-word className="block tabular-nums">Manila {time}</span>
        </div>
        <div data-intro-line className="absolute inset-x-0 top-1/2 h-px origin-left bg-white" />
      </div>

      <Nav current="about" />

      <main data-page>
        {/* Screen 1: the statement and the four things I do, each with a jump to its playground. */}
        <section className="relative flex min-h-svh flex-col justify-between" style={{ padding: phone ? `${m(76)} ${m(16)} ${m(24)}` : `calc(${NAV}px + ${u(24)}) ${u(20)} ${u(28)}` }}>
          <h1 data-statement className="font-medium leading-[1.08] tracking-[-0.03em]" style={{ fontSize: phone ? m(36) : u(56), maxWidth: phone ? undefined : u(660) }}>
            {STATEMENT}
          </h1>

          <div style={{ marginTop: phone ? m(48) : u(48) }}>
            <h2 className="text-black/45" style={small}>
              What I do
            </h2>
            <div data-rule className="h-px bg-black/20" style={{ marginTop: 10 }} />
            <ul className={phone ? "" : "grid grid-cols-4"}>
              {SKILLS.map((s, i) => (
                <li key={s.title.join(" ")} className={`relative ${phone ? "" : i ? "border-l border-black/15" : ""}`} style={{ padding: phone ? `${m(12)} 0` : `${u(16)} ${u(20)} ${u(20)} ${i ? u(20) : 0}` }}>
                  <div data-col className="flex flex-col" style={{ gap: phone ? m(4) : u(8) }}>
                    <h3 className="font-bold leading-tight" style={{ fontSize: phone ? m(17) : u(20) }}>
                      {s.title.join(" ")}
                    </h3>
                    <p className="leading-snug text-black/70" style={{ fontSize: phone ? m(14) : u(16), maxWidth: phone ? undefined : u(290) }}>
                      {s.text}
                    </p>
                    <a href={`#play-${i + 1}`} onClick={(e) => jump(e, `play-${i + 1}`)} data-cursor="play" className="nav-word self-start font-bold" style={{ ...small, marginTop: phone ? m(6) : u(28), minHeight: 24 }}>
                      Play ↓ 0{i + 1}
                    </a>
                  </div>
                  {phone && <div data-rule className="absolute inset-x-0 bottom-0 h-px bg-black/20" />}
                </li>
              ))}
            </ul>
            {!phone && <div data-rule className="h-px bg-black/20" />}
            <p data-cue className="flex justify-between text-black/45" style={{ ...small, marginTop: phone ? m(14) : u(24) }}>
              <a href="#play-0" onClick={(e) => jump(e, "play-0")} className="nav-word">
                Scroll to play with each one ↓
              </a>
              {phone && <span className="tabular-nums">Manila {time}</span>}
            </p>
          </div>
        </section>

        {PLAYS.map((p, k) => (
          <section
            key={p.title.join(" ")}
            id={`play-${k}`}
            data-play
            aria-label={p.title.join(" ")}
            className={`relative ${phone ? "" : "h-svh"}`}
            style={phone ? { paddingTop: m(72), paddingBottom: m(48) } : { minHeight: u(900) }}
          >
            <div data-row className="absolute h-px bg-black/20" style={{ top: 0, left: phone ? m(16) : u(20), right: phone ? m(16) : u(20) }} />
            <div className={phone ? "relative" : "absolute"} style={phone ? { margin: `0 ${m(16)}` } : { left: u(20), top: `calc(${NAV}px + ${u(16)})`, width: u(700) }}>
              <p className="overflow-hidden text-black/45" style={small}>
                <span data-label className="block">
                  {p.label}
                </span>
              </p>
              <h2 className="font-bold leading-[0.98] tracking-[-0.035em]" style={{ fontSize: phone ? m(44) : u(96), marginTop: phone ? m(10) : u(14) }}>
                {p.title[0]}
                <br />
                {p.title[1]}
              </h2>
              <p data-text className="leading-[1.45]" style={{ fontSize: phone ? m(15) : u(18), marginTop: phone ? m(12) : u(20), maxWidth: phone ? undefined : u(520) }}>
                {p.text}
              </p>
            </div>
            <span
              data-pill
              aria-hidden
              className="absolute rounded-full bg-black font-bold leading-none whitespace-nowrap text-white"
              style={phone ? { right: m(16), top: m(68), fontSize: 12, padding: "5px 10px" } : { right: u(20), top: `calc(${NAV}px + ${u(28)})`, ...small, padding: "7px 13px" }}
            >
              {p.hint}
            </span>

            <div
              data-band
              className={`${phone ? "relative" : "absolute"} inset-x-0 overflow-hidden`}
              style={phone ? ({ "--u": PHONE_U, height: u(BAND_H), marginTop: m(20) } as CSSProperties) : { top: `calc(100% - ${u(660)})`, height: u(BAND_H) }}
            >
              <div data-hz aria-hidden className="absolute inset-0">
                {horizons(k)}
              </div>
              <div data-art className="absolute inset-0">
                {art(k)}
              </div>
              {!phone && (
                <div data-controls className="flex flex-col" style={{ ...at({ l: 20, t: CONTROLS, w: 535 }), ...small, gap: u(24) }}>
                  {controls(k)}
                </div>
              )}
            </div>
            {phone && (
              <div data-controls className="flex flex-col" style={{ ["--u" as string]: "var(--m)", margin: `${m(16)} ${m(16)} 0`, fontSize: 15, gap: m(20) }}>
                {controls(k)}
              </div>
            )}
          </section>
        ))}

        {/* Elsewhere: the closing row. */}
        <footer data-end style={{ padding: phone ? `${m(24)} ${m(16)} ${m(28)}` : `${u(24)} ${u(20)} ${u(28)}` }}>
          <div data-endrule className="h-px bg-black/20" />
          <div className={phone ? "flex flex-col" : "grid grid-cols-4 items-baseline"} style={{ ...small, gap: phone ? m(14) : undefined, paddingTop: phone ? m(20) : u(24) }}>
            <p data-endcol className="text-black/45">Elsewhere</p>
            <p data-endcol className="flex flex-wrap" style={{ gap: phone ? m(20) : u(24) }}>
              <a href={`mailto:${contactEmail}`} className="nav-word font-bold">
                {contactEmail}
              </a>
              {LINKS.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" data-cursor="visit" className="nav-word">
                  {l.label}
                </a>
              ))}
            </p>
            <p data-endcol className={phone ? "" : "col-span-2 text-right"}>
              Based in the Philippines, working in any time zone
            </p>
          </div>
          <div data-endcol className="flex items-center justify-between" style={{ ...small, marginTop: phone ? m(48) : u(72) }}>
            <Switch on={false} />
            <span className="text-black/45">© 2026 marn</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
