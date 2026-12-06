"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type RefObject } from "react";
import { introDone } from "@/lib/intro";
import { at, u } from "@/lib/stage";
import { TRAVEL } from "@/lib/ease";

gsap.registerPlugin(useGSAP);

/** What the hero can do to the reel: cut to the next word, at the reel's own pace. */
export type ShuffleControl = { cut: () => void };

// The "Playground Selection" columns as drawn in Figma (top, word row, bottom): the first frame.
const FIGMA: string[][] = [
  ["A", "A", "G"],
  ["S", "D", "R"],
  ["F", "E", "A"],
  ["D", "S", "J"],
  ["E", "I", "G"],
  ["V", "G", "D"],
  ["F", "N", "S"],
  ["S", "F", "I"],
];
const FIRST = "DESIGN";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SPIN = 5; // random letters that pass the window per shuffle
// Fades the top and bottom rows like the Figma gradient (opaque from 32% to 68%).
const FADE = "linear-gradient(180deg, transparent 4%, #000 32%, #000 68%, transparent 96%)";
const WORD_CLASS = "font-bold text-black";
// Each column is a zero-width line at its own x, so no column can push another.
// It clips top and bottom only; letters centre on the line.
const COLUMN = "absolute top-0 left-1/2 h-full w-0 overflow-x-visible overflow-y-clip";
const CELL = "flex w-0 justify-center";
const GAP = 6 / 78; // em: the gap between word-row letters (6px at the 78px font size)
const SLOT = 44 / 78; // em: the Figma column pitch, used before fonts can be measured
const MOVE = 0.5; // share of the spin in which columns slide to their new x, before any column locks

const rand = () => LETTERS[Math.floor(Math.random() * LETTERS.length)];
const startOf = (word: string) => Math.floor((FIGMA.length - word.length) / 2);
const cellClass = (r: number, word: boolean) => (r === 1 && word ? `${CELL} ${WORD_CLASS}` : CELL);
const slotX = (i: number) => `${(i - (FIGMA.length - 1) / 2) * SLOT}em`;

function letter(ch: string, cls = CELL) {
  const s = document.createElement("span");
  s.className = cls;
  s.textContent = ch;
  return s;
}

/**
 * Hero word shuffle: odd columns spin up, even columns spin down, then lock left to right
 * onto the next word, which turns bold black and holds. All columns slide to the new word's
 * evenly spaced x in the first half of the spin, mid-blur, so nothing moves once letters lock.
 * Loops forever. Under reduced motion it holds still, and a cut swaps the word in place.
 */
export function Shuffle({
  words = ["DEV", "DESIGN", "GRAPHICS", "AI"],
  hold = 0.9,
  shuffle = 1.1,
  stagger = 0.08,
  controlRef,
  onWord,
}: {
  words?: string[];
  /** seconds the word stays locked */
  hold?: number;
  /** seconds the first column spins */
  shuffle?: number;
  /** seconds between columns locking */
  stagger?: number;
  controlRef?: RefObject<ShuffleControl | null>;
  /** called each time a word locks in */
  onWord?: (word: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const start = startOf(FIRST);

  useGSAP(
    () => {
      const el = root.current!;
      const live = el.querySelector<HTMLElement>("[data-live]")!;
      const reels = gsap.utils.toArray<HTMLElement>("[data-reel]", el);
      const cols = reels.map((r) => r.parentElement!);
      const row = cols[0].parentElement!;
      let alive = true;

      // Letter widths in em (regular and bold), measured once in one layout pass.
      const width = new Map<string, number>();
      const measure = () => {
        const em = parseFloat(getComputedStyle(row).fontSize);
        const probes = [...LETTERS].flatMap((ch) => [
          [ch, letter(ch, "absolute invisible")],
          [ch + "*", letter(ch, `absolute invisible ${WORD_CLASS}`)],
        ] as const);
        row.append(...probes.map(([, m]) => m));
        probes.forEach(([k, m]) => width.set(k, m.getBoundingClientRect().width / em));
        probes.forEach(([, m]) => m.remove());
      };
      const w = (ch: string, bold: boolean) => width.get(bold ? ch + "*" : ch) ?? SLOT;

      // Centre x (em) of each column so the word-row letters sit GAP apart.
      const layout = (row1: string[], s: number, len: number) => {
        const ws = row1.map((ch, i) => w(ch, i >= s && i < s + len));
        let x = -(ws.reduce((a, b) => a + b, 0) + GAP * (ws.length - 1)) / 2;
        return ws.map((wi) => {
          const c = x + wi / 2;
          x += wi + GAP;
          return `${c}em`;
        });
      };
      // A random letter no wider than the column's word letter plus a gap, so rows above and below never collide.
      const fit = (max: number) => {
        const ok = [...LETTERS].filter((ch) => w(ch, false) <= max);
        return ok.length ? ok[Math.floor(Math.random() * ok.length)] : "I";
      };

      // The next word's letters and column x's: shared by the spin and the reduced-motion swap.
      const plan = (word: string) => {
        const s = startOf(word);
        const targets = reels.map((_, i) => {
          const isWord = i >= s && i < s + word.length;
          const mid = isWord ? word[i - s] : rand();
          const max = w(mid, isWord) + GAP;
          return [fit(max), mid, fit(max)];
        });
        const xs = layout(
          targets.map((t) => t[1]),
          s,
          word.length,
        );
        return { s, targets, xs };
      };
      const land = (word: string) => {
        live.textContent = word;
        onWord?.(word);
      };

      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let measured = false;
      const ready = document.fonts.ready.then(() => {
        if (!alive) return;
        measure();
        const xs = layout(
          FIGMA.map((c) => c[1]),
          start,
          FIRST.length,
        );
        cols.forEach((c, i) => {
          c.style.translate = "none"; // the pre-measure slot; GSAP's x takes over
          gsap.set(c, { x: xs[i] });
        });
        measured = true;
      });

      let wi = Math.max(0, words.indexOf(FIRST));
      let current: gsap.core.Animation | undefined;
      let spinning = false;
      let queued = 0; // cuts that came mid-spin: each starts the next spin as soon as the last one lands

      function cycle() {
        wi = (wi + 1) % words.length;
        const word = words[wi];
        const { s, targets, xs } = plan(word);
        const tl = gsap.timeline();

        reels.forEach((reel, i) => {
          const isWord = i >= s && i < s + word.length;
          const target = targets[i].map((ch, r) => letter(ch, cellClass(r, isWord)));
          // Letters keep their own style the whole way through, so nothing swaps when a word locks or leaves.
          const shown = Array.from(reel.children, (c) => letter(c.textContent ?? "", c.className));
          const blur = Array.from({ length: SPIN }, () => letter(rand()));
          const up = i % 2 === 0; // Figma columns 1, 3, 5, 7
          const strip = up ? [...shown, ...blur, ...target] : [...target, ...blur, ...shown];
          const end = -((strip.length - 3) / strip.length) * 100;
          const duration = shuffle + i * stagger;
          reel.replaceChildren(...strip);

          tl.to(cols[i], { x: xs[i], duration: shuffle * MOVE, ease: TRAVEL }, 0);
          tl.fromTo(
            reel,
            { yPercent: up ? 0 : end },
            {
              yPercent: up ? end : 0,
              duration,
              ease: TRAVEL,
              onComplete: () => {
                reel.replaceChildren(...target);
                gsap.set(reel, { yPercent: 0 });
              },
            },
            0,
          );
        });

        // The line changes as the word's first column locks, so it arrives with the word, not after it.
        tl.call(() => land(word), [], shuffle + s * stagger);
        tl.call(() => {
          spinning = false;
          if (!queued) return;
          queued--;
          tl.kill();
          cycle();
        });
        tl.call(cycle, [], `+=${hold}`);
        spinning = true;
        current = tl;
      }

      // Reduced motion: no spin and no autoplay; a cut swaps the word in place.
      function swap() {
        wi = (wi + 1) % words.length;
        const word = words[wi];
        const { s, targets, xs } = plan(word);
        reels.forEach((reel, i) => {
          const isWord = i >= s && i < s + word.length;
          reel.replaceChildren(...targets[i].map((ch, r) => letter(ch, cellClass(r, isWord))));
          gsap.set(cols[i], { x: xs[i] });
        });
        land(word);
      }

      let started = false;
      if (controlRef) {
        controlRef.current = {
          cut() {
            if (!measured) return;
            if (reduced) return swap();
            if (!started) return;
            if (spinning) {
              queued++;
              return;
            }
            current?.kill();
            cycle();
          },
        };
      }

      if (reduced) {
        return () => {
          alive = false;
          if (controlRef) controlRef.current = null;
        };
      }

      // Hold the first word until the loader has handed over.
      Promise.all([introDone, ready]).then(() => {
        if (!alive) return;
        started = true;
        current = gsap.delayedCall(hold, cycle);
      });

      // Pause while the hero is off screen.
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? current?.resume() : current?.pause()));
      io.observe(el);
      return () => {
        alive = false;
        io.disconnect();
        current?.kill();
        if (controlRef) controlRef.current = null;
      };
    },
    { scope: root },
  );

  return (
    // Wider than the 352px Figma box so overhanging edge letters stay inside the mask, which clips at the box.
    <div ref={root} className="ph-reel" style={at({ lr: 852, cy: 380, w: 448, h: 264 })}>
      <p data-live className="sr-only">
        {FIRST}
      </p>
      <div
        aria-hidden
        className="ph-reel-type relative h-full font-oswald text-[#b5b5b5]"
        style={{ fontSize: u(78), lineHeight: u(88), maskImage: FADE }}
      >
        {FIGMA.map((col, i) => (
          <div key={i} className={COLUMN} style={{ translate: slotX(i) }}>
            <div data-reel className="will-change-transform">
              {col.map((ch, r) => (
                <span key={r} className={cellClass(r, i >= start && i < start + FIRST.length)}>
                  {ch}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
