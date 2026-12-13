"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FadeContent } from "@/components/FadeContent";
import { SkillBranches } from "@/components/skills/SkillBranches";
import { SkillChips } from "@/components/skills/SkillChips";
import { SkillLines } from "@/components/skills/SkillLines";
import { SkillVector } from "@/components/skills/SkillVector";
import { SkillWave } from "@/components/skills/SkillWave";
import { m, usePhone } from "@/lib/phone";
import { at, u } from "@/lib/stage";

export function Art({ src, style, label }: { src: string; style: CSSProperties; label?: string }) {
  return <Image src={src} alt={label ?? ""} width={100} height={100} unoptimized draggable={false} style={style} />;
}

export type Skill = {
  title: [string, string];
  text: string;
  cursor?: string;
  /** the horizon's pieces in the skill's own 1440 x 1024 drawing, from Figma */
  rules: [number, number][];
};

export const SKILLS: Skill[] = [
  { title: ["Software", "Engineering"], text: "I build full-stack applications and software, making sure they're properly tested and reliable from end to end.", cursor: "knock", rules: [[0, 700], [1330, 1440]] },
  { title: ["Design", "Engineering"], text: "Interfaces and prototypes, designed and built by the same me.", rules: [[0, 780], [1300, 1440]] },
  { title: ["AI", "Engineering"], text: "AI workflows that you can pause, edit and check.", rules: [[0, 620], [1181, 1440]] },
  { title: ["Graphic", "Design"], text: "Posters, type and motion.", cursor: "push", rules: [[0, 580]] },
];
const INTRO = "I design and build websites and mobile apps end to end, from UX research to finished UI and the code that ships it.";

// Figma px in the one 1440 x 1024 frame. The top holds the title and the index; the playground band holds the horizon.
const ROW = 88;
const BAND_TOP = 440;
export const BAND_H = 560;
export const CONTROLS = 320; // the controls' top in the band: under the horizon, on the left, the same for every skill
export const CROP = [100, 924]; // the slice of each skill's drawing the band shows, centred on its horizon (y 512)
export const S = BAND_H / (CROP[1] - CROP[0]);
export const WAVE_W = 880;
// Phone: the band shows the same slice of each drawing, 880 Figma px wide across the 390 px screen.
export const PHONE_U = `calc(var(--m) * ${(390 / 880 / S).toFixed(4)})`;

export function Meter({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="block font-inter leading-[1.4]" data-cursor="slide">
      <span className="flex justify-between">
        <span>{label}</span>
        <output className="text-muted tabular-nums">
          {value} {unit}
        </output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="meter"
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      />
    </label>
  );
}

/** A labelled text field with an underline. Enter calls onEnter when given. */
export function Field({ label, value, max, onChange, onEnter }: { label: string; value: string; max: number; onChange: (v: string) => void; onEnter?: () => void }) {
  return (
    <label className="block font-inter leading-[1.4]" data-cursor="type">
      <span className="block">{label}</span>
      <input
        type="text"
        value={value}
        maxLength={max}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || !onEnter) return;
          e.preventDefault();
          onEnter();
        }}
        className="field"
      />
    </label>
  );
}

/** A plain-text action, underlined under the pointer, like the menu words. */
export function Action({ children, onClick, cursor }: { children: ReactNode; onClick: () => void; cursor: string }) {
  return (
    <button type="button" onClick={onClick} data-cursor={cursor} className="nav-word font-inter leading-[1.4]">
      {children}
    </button>
  );
}

/** A piece of the horizon across the band, from `left` to `right` (CSS lengths from the band's left edge). */
export function Horizon({ left, right }: { left: string; right: string }) {
  return <div aria-hidden className="absolute h-[2px] bg-black" style={{ top: "calc(50% - 1px)", left, width: `calc(${right} - ${left})` }} />;
}
// x in a skill's drawing -> its place in the band: drawings are scaled from the right edge.
export const bandX = (x: number) => (x <= 0 ? "0px" : x >= 1440 ? "100%" : `calc(100% - ${u((1440 - x) * S)})`);

type View = number | null; // a skill, or the skill sets intro

/**
 * Skill sets in one frame. The four skills are an index; choosing one shoves the title column aside for the
 * skill's name and line, a back arrow pops up, and the skill's playground takes the wave's place on the horizon.
 */
export function Skills() {
  const phone = usePhone();
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState<View>(null);
  const [leaving, setLeaving] = useState<{ view: View; back: boolean } | null>(null); // the column being shoved out
  const [picked, setPicked] = useState(false); // once any skill is chosen, the "click one" hint has done its job
  // The playgrounds' own state, kept here so their controls can sit in the band's left corner.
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

  const go = (next: View) => {
    if (next === open) return;
    setPicked(true);
    // Under reduced motion there is no shove, so nothing is left to clear.
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setLeaving({ view: open, back: next === null });
    setOpen(next);
  };
  const back = () => {
    if (open !== null) names.current[open]?.focus();
    go(null);
  };
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && back();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const column = (view: View, cls: string, live: boolean) => {
    const skill = view === null ? null : SKILLS[view];
    return (
      <div
        key={`${view}-${live}`}
        className={`${cls} flex flex-col items-start ${live ? "" : "absolute inset-x-0 top-0"}`}
        aria-hidden={!live}
        inert={!live}
        onAnimationEnd={live ? undefined : (e) => e.target === e.currentTarget && setLeaving(null)}
      >
        {skill && (
          <button
            type="button"
            onClick={back}
            data-cursor="back"
            aria-label="Back to skill sets"
            className="pop-in group flex items-center font-inter leading-[1.4]"
            style={{ fontSize: u(18), gap: u(10), marginLeft: u(6), marginBottom: u(16), height: u(28) }}
          >
            <svg viewBox="0 0 24 24" aria-hidden className="transition-transform duration-300 ease-arrive group-hover:-translate-x-1" style={{ width: u(24), height: u(24) }}>
              <path d="M20 12H4M10 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Skill sets
          </button>
        )}
        {/* The intro holds the back link's room, so its title and line start where a skill's do and a pick only shoves sideways. */}
        {!skill && <div aria-hidden style={{ height: u(44) }} />}
        <h2 className="font-outfit font-bold leading-[1.26] whitespace-nowrap" style={{ fontSize: phone ? m(44) : u(77) }}>
          {skill ? (
            <>
              {skill.title[0]}
              <br />
              {skill.title[1]}
            </>
          ) : (
            <>
              SKILL
              <br />
              SETS
            </>
          )}
        </h2>
        <p className="font-inter leading-[1.4]" style={
            phone
              ? { fontSize: m(14), width: m(350), marginTop: m(10), minHeight: "4.2em" } // three lines: the row under it stays put
              : { fontSize: u(18), width: u(535), marginTop: u(20), marginLeft: u(6) }
          }>
          {skill ? skill.text : INTRO}
        </p>
      </div>
    );
  };

  const art = (k: number): ReactNode =>
    [
      <div key="se">
        <Art src="/figma/se-brace-open.svg" style={at({ lr: 686, cy: 166, w: 158, h: 692 })} />
        <Art src="/figma/se-brace-close.svg" style={at({ lr: 1186, cy: 166, w: 144.699, h: 692 })} />
        <Art src="/figma/se-brace-tip.svg" style={at({ lr: 1316, cy: 498, w: 28, h: 28 })} />
        <SkillChips addRef={addWord} />
      </div>,
      <SkillVector key="de" resetRef={resetShape} />,
      <SkillBranches key="ai" idea={idea.trim().toUpperCase()} />,
      <SkillLines key="gd" word={poster} count={lines} weight={weight} saveRef={savePoster} />,
    ][k];

  const drop = () => {
    const w = draft.trim();
    if (!w) return;
    addWord.current?.(w);
    setDraft("");
  };
  const controls = (k: View): ReactNode => {
    // A field and its button: on a phone the field takes the room and the button keeps its own width.
    const two = (a: ReactNode, b: ReactNode, fit = false) => (
      <div className="grid" style={{ columnGap: u(40), gridTemplateColumns: phone && fit ? "1fr auto" : "1fr 1fr" }}>
        {a}
        {b}
      </div>
    );
    if (k === null)
      return two(
        <Meter label="Wavelength" value={length} min={40} max={400} unit="px" onChange={setLength} />,
        <Meter label="Amplitude" value={amp} min={0} max={120} unit="px" onChange={setAmp} />,
      );
    if (k === 0)
      return two(
        <Field label="Drop a word in the braces" value={draft} max={16} onChange={setDraft} onEnter={drop} />,
        <div className="self-end">
          <Action onClick={drop} cursor="drop">
            Drop it
          </Action>
        </div>,
        true,
      );
    if (k === 1)
      return (
        <Action onClick={() => resetShape.current?.()} cursor="reset">
          Reset the circle
        </Action>
      );
    if (k === 2) return two(<Field label="Your idea" value={idea} max={10} onChange={setIdea} />, null);
    return (
      <div className="flex flex-col" style={{ gap: u(24) }}>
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
      </div>
    );
  };

  const skill = open === null ? null : SKILLS[open];
  const hintArrow = (d: string) => (
    <svg viewBox="0 0 24 24" className="hint-arrow" style={{ width: phone ? m(16) : u(20), height: phone ? m(16) : u(20) }}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  return (
    <section
      id="skills"
      className="relative overflow-x-clip bg-white"
      aria-label="Skill sets"
      style={phone ? { paddingTop: m(64), paddingBottom: m(40) } : { height: u(1024), marginTop: u(96) }}
    >
      {/* Title and line stack in one column; a new choice shoves the old column out the way it came. */}
      <FadeContent
        blur
        className={phone ? "relative" : "absolute"}
        style={phone ? { ["--u" as string]: "calc(var(--m) * 0.78)", marginLeft: m(20), width: m(350) } : at({ l: 34, t: 36, w: 680 })}
      >
        <div className="relative">
          {leaving && column(leaving.view, leaving.back ? "shove-out-r" : "shove-out-l", false)}
          {column(open, leaving ? (leaving.back ? "shove-in-l" : "shove-in-r") : "", true)}
        </div>
      </FadeContent>

      {/* A quiet pointer at the index until the first pick; decorative, the buttons say what they do. */}
      {!phone && (
        <p
          aria-hidden
          className={`pointer-events-none flex items-center justify-end font-inter text-muted transition-opacity duration-700 ease-arrive ${picked ? "opacity-0" : "opacity-100"}`}
          style={{ ...at({ r: 744, t: 40 + ROW / 2, w: 160 }), fontSize: u(14), gap: u(8), translate: "0 -50%" }}
        >
          click one
          {hintArrow("M4 12h16M14 6l6 6-6 6")}
        </p>
      )}

      {/* The index. On a phone it is a row of four words under the title, so the wave's controls sit as the skills' do. */}
      <ul
        className={phone ? "relative flex" : "border-b border-black/15"}
        style={phone ? { margin: `${m(16)} ${m(20)} 0`, gap: m(22) } : at({ lr: 760, t: 40, w: 640 })}
      >
        {/* Phone: the hint hangs under the row, in the band's empty top, so the row sits where it will with a skill open. */}
        {phone && open === null && (
          <li
            aria-hidden
            className={`pointer-events-none absolute left-0 top-full flex items-center font-inter text-muted transition-opacity duration-700 ease-arrive ${picked ? "opacity-0" : "opacity-100"}`}
            style={{ fontSize: m(14), gap: m(6), marginTop: m(4) }}
          >
            {hintArrow("M12 20V4M6 10l6-6 6 6")}
            tap one
          </li>
        )}
        {SKILLS.map((s, k) => {
          const row = phone;
          return (
            <li key={s.title.join(" ")} className={row ? "" : "border-t border-black/15"}>
              <button
                ref={(b) => void (names.current[k] = b)}
                type="button"
                aria-expanded={open === k}
                aria-controls="skill-panel"
                aria-label={row ? s.title.join(" ") : undefined}
                data-cursor={open === k ? "close" : "open"}
                onClick={() => (open === k ? back() : go(k))}
                className={`block text-left font-outfit leading-[1.26] transition-colors duration-300 ${row ? "" : "w-full"} ${
                  open === k
                    ? `font-bold text-black ${row ? "underline decoration-[1.5px] underline-offset-[0.35em]" : ""}`
                    : open === null
                      ? "font-normal text-black hover:text-black/60"
                      : "font-normal text-muted hover:text-black/60"
                }`}
                style={phone ? (row ? { fontSize: m(18), minHeight: m(44) } : { height: m(55), fontSize: m(28) }) : { height: u(ROW - 1), fontSize: u(44) }}
              >
                {row ? s.title[0] : s.title.join(" ")}
              </button>
            </li>
          );
        })}
      </ul>

      {/* The playground band: the wave, or the chosen skill's drawing scaled so its horizon runs through the middle. */}
      <div
        id="skill-panel"
        role="region"
        aria-label={skill ? skill.title.join(" ") : "Wave"}
        className={`${phone ? "relative" : "absolute"} inset-x-0 overflow-hidden`}
        style={phone ? { ["--u" as string]: PHONE_U, height: u(BAND_H), marginTop: m(8) } : { top: u(BAND_TOP), height: u(BAND_H) }}
      >
        <div key={open ?? "intro"} className="swap-in absolute inset-0" style={{ animationDelay: "0.12s" }}>
          {skill ? (
            <>
              {/* The horizon is drawn here, not inside the scaled drawing, so it keeps one weight. */}
              {skill.rules.map(([x1, x2]) => (
                <Horizon key={x1} left={bandX(x1)} right={bandX(x2)} />
              ))}
              <section
                aria-label={skill.title.join(" ")}
                data-cursor={skill.cursor}
                className="absolute right-0"
                style={{ top: u(-CROP[0] * S), width: u(1440), height: u(1024), transform: `scale(${S})`, transformOrigin: "top right" }}
              >
                {art(open!)}
              </section>
            </>
          ) : (
            <>
              <Horizon left="0px" right={`calc(100% - ${u(WAVE_W)})`} />
              <SkillWave length={length} amp={amp} y={BAND_H / 2} />
            </>
          )}
          {!phone && <div style={{ ...at({ l: 40, t: CONTROLS, w: 535 }), fontSize: u(14) }}>{controls(open)}</div>}
        </div>
      </div>
      {/* Phone: the controls under the band, full width for the thumb and the keyboard. */}
      {phone && (
        <div key={open ?? "intro"} className="swap-in" style={{ ["--u" as string]: "var(--m)", animationDelay: "0.12s", margin: `${m(8)} ${m(20)} 0`, fontSize: m(14) }}>
          {controls(open)}
        </div>
      )}
    </section>
  );
}
