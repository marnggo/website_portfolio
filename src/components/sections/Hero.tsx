"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { FadeContent } from "@/components/FadeContent";
import { HeroMark } from "@/components/HeroMark";
import { Rule } from "@/components/Rule";
import { Shuffle, type ShuffleControl } from "@/components/Shuffle";
import { scrollToId } from "@/lib/scrollTarget";
import { at } from "@/lib/stage";
import { ARRIVE } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

// Each reel word's line, taken from its skill panel.
const LINES: Record<string, string> = {
  DEV: "Next.js and TypeScript products, with tests.",
  DESIGN: "Interfaces and prototypes, designed and built by the same person.",
  GRAPHICS: "Posters, type and motion, and the shaders that draw them.",
  AI: "AI workflows that people can pause, edit and check.",
};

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

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Frame "Direction B — Title card": {MARN} sits on the horizon, the reel further along the same line.
 * The pointer is the camera: across racks focus between the name and the reel, up and down tilts the
 * two planes at different depths, and a click cuts to the next discipline,
 * whose line (a link to the work) takes the lower right.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const namePlane = useRef<HTMLDivElement>(null);
  const reelPlane = useRef<HTMLDivElement>(null);
  const control = useRef<ShuffleControl | null>(null);
  const pullToReel = useRef<() => void>(() => {});
  const [word, setWord] = useState("DESIGN");
  const line = LINES[word] ?? LINES.DESIGN;
  const time = useManilaTime();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const [name, reel] = [namePlane.current!, reelPlane.current!];
        // focus: 0 on the name, 1 on the reel. depth: 0 when nobody is aiming, so both stay sharp.
        const cam = { focus: 0.5, depth: 0, tx: 0, ty: 0 };
        const goal = { ...cam };
        let lockUntil = 0;
        let touch = false;

        const apply = () => {
          const unit = Math.min(el.clientWidth / 1440, el.clientHeight / 1024);
          const softName = cam.depth * cam.focus;
          const softReel = cam.depth * (1 - cam.focus);
          // The name is the foreground plane, so it travels furthest.
          gsap.set(name, { x: -cam.tx * 28 * unit, y: -cam.ty * 20 * unit, opacity: 1 - 0.6 * softName, filter: `blur(${5 * softName * unit}px)` });
          gsap.set(reel, { x: -cam.tx * 10 * unit, y: -cam.ty * 8 * unit, opacity: 1 - 0.65 * softReel, filter: `blur(${6 * softReel * unit}px)` });
        };
        const go = () => gsap.to(cam, { ...goal, duration: 0.8, ease: ARRIVE, overwrite: true, onUpdate: apply });
        const rest = () => {
          Object.assign(goal, { depth: 0, tx: 0, ty: 0 });
          go();
        };

        const move = (e: PointerEvent) => {
          touch = e.pointerType !== "mouse";
          const r = el.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width;
          Object.assign(goal, { tx: nx - 0.5, ty: (e.clientY - r.top) / r.height - 0.5, depth: 1 });
          if (performance.now() > lockUntil) goal.focus = smooth(0.4, 0.6, nx);
          go();

        };

        // A cut pulls focus onto the reel while the new word lands.
        pullToReel.current = () => {
          lockUntil = performance.now() + 1100;
          Object.assign(goal, { focus: 1, depth: 1 });
          go();
          if (touch) gsap.delayedCall(1.4, rest);
        };
        const down = (e: PointerEvent) => void (touch = e.pointerType !== "mouse");
        const focusIn = () => {
          Object.assign(goal, { focus: 1, depth: 1 });
          go();
        };

        el.addEventListener("pointermove", move);
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointerleave", rest);
        reel.addEventListener("focusin", focusIn);
        reel.addEventListener("focusout", rest);
        return () => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointerleave", rest);
          reel.removeEventListener("focusin", focusIn);
          reel.removeEventListener("focusout", rest);
          gsap.killTweensOf(cam);
          gsap.set([name, reel], { clearProps: "transform,opacity,filter" });
          pullToReel.current = () => {};
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Any click in the hero is a cut, except on a link, which goes where it says.
  const cut = (e: MouseEvent) => {
    if ((e.target as Element).closest("a")) return;
    control.current?.cut();
    pullToReel.current();
  };

  return (
    <section ref={root} id="top" className="stage select-none bg-white" aria-label="Intro" onClick={cut}>
      <Rule x1={0} x2={876} anchor="r" className="ph-hero-rule" />
      <Rule x1={1276} x2={1440} anchor="r" className="max-md:hidden" />
      <div ref={namePlane} className="hero-plane">
        <HeroMark />
      </div>
      <div ref={reelPlane} className="hero-plane">
        <Shuffle controlRef={control} onWord={setWord} />
        <button type="button" aria-label="Show the next discipline" className="ph-reel absolute" style={at({ lr: 852, cy: 380, w: 448, h: 264 })} />
      </div>
      <FadeContent afterIntro delay={250} className="ph-hero-time" style={at({ l: 40, t: 32, fs: 18 })}>
        <p className="font-inter leading-[1.4] tabular-nums">
          Philippines{time && <>, <time>{time}</time></>}
          <br />
          Working globally.
        </p>
      </FadeContent>
      <FadeContent afterIntro delay={150} className="ph-hero-line" style={at({ lr: 900, b: 770, w: 500, fs: 32 })}>
        <p aria-live="polite" className="font-inter leading-[1.25]">
          <a
            key={word}
            href="#work"
            data-cursor="open"
            className="hero-line"
            onClick={(e) => {
              e.preventDefault();
              scrollToId("work");
            }}
          >
            {line}
          </a>
        </p>
      </FadeContent>
      <FadeContent afterIntro delay={400} className="max-md:hidden" style={at({ l: 40, b: 969, fs: 18 })}>
        <p className="font-inter leading-[1.4]">© 2026 Marione Galman. All rights reserved.</p>
      </FadeContent>
    </section>
  );
}
