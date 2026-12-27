import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

/**
 * How each project says its hypothesis. The sentence always ends up set and readable; how it gets there is
 * the project's own idea. Every timeline lasts 1 and is scrubbed by the case study's pinned first screen.
 */
type Stage = {
  /** The coloured screen; its own box is the viewport while pinned. */
  panel: HTMLElement;
  /** The hypothesis itself. */
  text: HTMLElement;
  phone: boolean;
  /** Undo anything that GSAP does not put back by itself. */
  onRevert: (undo: () => void) => void;
};
type Play = (s: Stage) => gsap.core.Timeline;

const split = (el: HTMLElement) => SplitText.create(el, { type: "words,chars" });
const line = () => gsap.timeline({ defaults: { ease: "none" } });

/** A decorative element that lives only as long as the timeline. */
function add({ onRevert }: Stage, parent: HTMLElement, css: gsap.TweenVars, html = "") {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = html;
  parent.append(el);
  gsap.set(el, { position: "absolute", left: 0, top: 0, pointerEvents: "none", ...css });
  onRevert(() => el.remove());
  return el;
}

/** Splice: the words stream in, the run is paused halfway, and the rest is put right by hand. */
const interrupt: Play = (s) => {
  const { words } = split(s.text);
  const cut = words.findIndex((w) => w.textContent!.includes(",")) + 1;
  const bar = `<i style="display:block;width:.13em;height:.72em;background:currentColor"></i>`;
  const caret = add(s, s.text, { display: "flex", gap: "0.1em", color: "#d42a20" }, bar + bar);
  const after = (w: Element) => ({ x: (w as HTMLElement).offsetLeft + (w as HTMLElement).offsetWidth + 8, y: (w as HTMLElement).offsetTop + (w as HTMLElement).offsetHeight * 0.16 });
  const second = caret.lastElementChild;
  const tl = line().set(second, { autoAlpha: 0 }, 0);
  words.slice(0, cut).forEach((w, i) => {
    const at = (i / cut) * 0.4;
    tl.fromTo(w, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, at).set(caret, after(w), at);
  });
  return tl
    .set(second, { autoAlpha: 1 }, 0.42)
    .to(words.slice(0, cut), { opacity: 0.45, duration: 0.06 }, 0.42)
    .to(words.slice(0, cut), { opacity: 1, duration: 0.06 }, 0.58)
    .fromTo(words.slice(cut), { x: () => s.panel.clientWidth, skewX: -24 }, { x: 0, skewX: 0, duration: 0.3, stagger: 0.012, ease: "expo.out" }, 0.58)
    .to(caret, { autoAlpha: 0, duration: 0.04 }, 0.58);
};

/** Traffic Jam: the letters drive in, one brakes, and the stop travels back through everyone behind it. */
const brake: Play = (s) => {
  const { chars } = split(s.text);
  const jam = { keyframes: [{ x: "-0.13em", color: "#ff9d8f", duration: 0.05 }, { x: 0, color: "#ffffff", duration: 0.07 }] };
  return line()
    .from(chars, { x: () => s.panel.clientWidth * 1.05, duration: 0.42, ease: "power3.out", stagger: { amount: 0.22 } }, 0)
    .to(chars, { ...jam, stagger: { amount: 0.2 } }, 0.5)
    .to(chars, { ...jam, stagger: { amount: 0.2 } }, 0.66);
};

/** Second Tide: the river comes up behind the sentence and stops at the campaign's own 60%. */
const rise: Play = (s) => {
  const water = add(s, s.panel, { width: "100%", height: "100%", background: "#74603a", color: "#f6f1df" });
  // The words again, in the colour that reads under water; clipped to the waterline with everything else.
  const copy = s.panel.querySelector("[data-face]")!.cloneNode(true) as HTMLElement;
  water.append(copy);
  const { words } = split(s.text);
  const at = { level: -0.04 };
  const page = s.panel.closest<HTMLElement>(".case")!;
  s.onRevert(() => ["--foot", "--foot-ink"].forEach((name) => page.style.removeProperty(name)));
  const surface = () => {
    const steps = 28;
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const y = (1 - at.level) * 100 + Math.sin(i * 0.7 + at.level * 16) * 0.9 + Math.sin(i * 0.33 - at.level * 11) * 0.7;
      return `${((i / steps) * 100).toFixed(2)}% ${y.toFixed(2)}%`;
    });
    water.style.clipPath = `polygon(${pts.join(",")},100% 101%,0% 101%)`;
    // The row of parts at the foot goes under with everything else.
    page.style.setProperty("--foot", at.level > 0.04 ? "#74603a" : "");
    page.style.setProperty("--foot-ink", at.level > 0.04 ? "#f6f1df" : "");
  };
  surface();
  return line()
    .from(words, { opacity: 0.14, duration: 0.25, stagger: { amount: 0.5 } }, 0)
    .to(at, { level: 0.6, duration: 1, ease: "sine.inOut", onUpdate: surface }, 0);
};

/** Shader Studio: the sliders start all the way up, and the letters come back from it. */
const distort: Play = (s) => {
  const { chars } = split(s.text);
  const inks = ["#ff8a5c", "#ffc3b0", "#d1487a", "#ffffff"];
  return line().from(chars, {
    x: (i) => Math.sin(i * 0.9) * s.panel.clientWidth * 0.12,
    y: (i) => Math.cos(i * 0.55) * s.panel.clientHeight * 0.3,
    rotation: (i) => Math.sin(i * 0.7) * 80,
    scaleX: (i) => 1 + 2.4 * Math.abs(Math.sin(i * 0.5)),
    scaleY: (i) => 1 + 1.6 * Math.abs(Math.cos(i * 0.37)),
    skewX: (i) => Math.sin(i * 0.4) * 55,
    color: (i) => inks[i % inks.length],
    duration: 0.65,
    ease: "power2.inOut",
    stagger: { amount: 0.35 },
  });
};

/** Air Theremin: a light plays along the sentence, and each letter hums until the note settles. */
const play: Play = (s) => {
  const { chars } = split(s.text);
  const W = s.text.clientWidth;
  const x = (chars as HTMLElement[]).map((c) => c.offsetLeft + (c.offsetParent === s.text ? 0 : (c.offsetParent as HTMLElement).offsetLeft));
  const setY = chars.map((c) => gsap.quickSetter(c, "y", "px"));
  const hand = add(s, s.text, { width: 26, height: 26, borderRadius: "50%", background: "#fff", boxShadow: "0 0 50px 22px rgb(255 255 255 / 0.45)" });
  const at = { p: 0 };
  const hum = () => {
    const loud = (1 - at.p) ** 1.4 * s.panel.clientWidth * 0.12;
    const note = (px: number) => loud * Math.sin((1 + 4 * at.p) * Math.PI * (px / W)) * Math.cos(at.p * 24);
    setY.forEach((set, i) => set(note(x[i])));
    gsap.set(hand, { x: W * at.p, y: s.text.clientHeight / 2 + note(W * at.p) });
  };
  hum();
  return line()
    .to(at, { p: 1, duration: 1, onUpdate: hum }, 0)
    .from(chars, { opacity: 0, duration: 0.08, stagger: { amount: 0.6 } }, 0)
    .to(hand, { autoAlpha: 0, duration: 0.1 }, 0.9);
};

/** AI Search: the words lie on a sheet as loose passages, and are picked off it in the right order. */
const FLAT = { rotation: 30, skewX: -30, scaleX: 1, scaleY: 0.866 }; // the top face of an isometric box
const retrieve: Play = (s) => {
  const { words } = split(s.text);
  const W = s.panel.clientWidth;
  const cols = 5;
  const cell = W * (s.phone ? 0.14 : 0.085);
  const cx = s.text.clientWidth * (s.phone ? 0.5 : 0.6);
  const cy = s.text.clientHeight / 2 - cell * 1.5;
  const spot = (i: number) => {
    const n = (i * 7) % words.length; // scattered, but the same way every time
    return [n % cols, Math.floor(n / cols)];
  };
  const side = cell * cols * 1.25;
  const sheet = add(s, s.text, { width: side, height: side, x: cx - side / 2, y: s.text.clientHeight / 2 - side / 2, ...FLAT, border: "1.5px solid rgb(255 255 255 / 0.6)" });
  return line()
    .fromTo(
      words,
      {
        x: (i, w: HTMLElement) => cx + (spot(i)[0] - spot(i)[1]) * cell * 0.866 - w.offsetLeft - w.offsetWidth / 2,
        y: (i, w: HTMLElement) => cy + ((spot(i)[0] + spot(i)[1]) * cell) / 2 - w.offsetTop,
        ...FLAT,
        scaleX: 0.36,
        scaleY: 0.31,
        opacity: 0.6,
      },
      { x: 0, y: 0, rotation: 0, skewX: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: 0.34, stagger: { amount: 0.6 }, ease: "power3.inOut" },
      0.06,
    )
    .to(sheet, { autoAlpha: 0, y: "+=60", duration: 0.3 }, 0.6);
};

/** Brevity: the hypothesis is buried in meeting talk, which is struck out and cut. */
const cut: Play = (s) => {
  const talk = ["um,", "so basically", "like I said,", "circling back,", "you know,", "to be honest", "can you hear me?", "sort of", "going forward,", "sorry, go ahead,"];
  const { words } = split(s.text);
  const fillers = talk.map((t, i) => {
    const el = document.createElement("span");
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = "display:inline-block;position:relative;overflow:clip;white-space:pre;opacity:.5";
    el.innerHTML = `${t} <i style="position:absolute;left:0;right:.25em;top:52%;height:.07em;background:currentColor;transform-origin:0 50%"></i>`;
    words[Math.floor((i / talk.length) * words.length)].before(el);
    s.onRevert(() => el.remove());
    return el;
  });
  return line()
    .from(fillers.map((f) => f.lastElementChild), { scaleX: 0, duration: 0.12, stagger: { amount: 0.35 } }, 0.05)
    .to(fillers, { width: 0, opacity: 0, duration: 0.14, stagger: { amount: 0.4 }, ease: "power2.inOut" }, 0.4);
};

/** Koigiri: you start inside the first letter, and pull back until it is a sentence. */
const enter: Play = (s) => {
  const { chars } = split(s.text);
  const [t, c, p] = [s.text, chars[0], s.panel].map((e) => e.getBoundingClientRect());
  const ox = c.left - t.left + c.width / 2;
  const oy = c.top - t.top + c.height / 2;
  return line().fromTo(
    s.text,
    { scale: 60, x: p.width / 2 - (t.left - p.left) - ox, y: p.height / 2 - (t.top - p.top) - oy, transformOrigin: `${ox}px ${oy}px`, force3D: false },
    { scale: 1, x: 0, y: 0, duration: 0.95, ease: "expo.out" },
    0,
  );
};

/** Plum: a blue plate and a coral one slide into register, and the words are plum where both inks land. */
const overlap: Play = (s) => {
  const plate = (color: string) => {
    const el = s.text.cloneNode(true) as HTMLElement;
    el.removeAttribute("data-bet");
    el.setAttribute("aria-hidden", "true");
    s.text.after(el);
    gsap.set(el, { position: "absolute", left: s.text.offsetLeft, top: s.text.offsetTop, width: s.text.offsetWidth, margin: 0, color, mixBlendMode: "multiply" });
    s.onRevert(() => el.remove());
    return el;
  };
  const [blue, coral] = [plate("#4b5ff2"), plate("#ff5a48")];
  gsap.set(s.text, { opacity: 0 }); // still read out; the two plates draw it
  const far = () => s.panel.clientWidth * 0.55;
  return line()
    .from(blue, { x: () => -far(), y: -60, rotation: -7, duration: 0.95, ease: "power2.out" }, 0)
    .from(coral, { x: far, y: 70, rotation: 6, duration: 0.95, ease: "power2.out" }, 0);
};

/** Resibo: a line reads down the sentence, boxing each word as it finds it. */
const read: Play = (s) => {
  const words = split(s.text).words as HTMLElement[];
  const H = s.text.clientHeight;
  const W = s.text.clientWidth;
  const scan = add(s, s.text, { width: "100%", height: 4, background: "#0b1f16", boxShadow: "0 -40px 60px 10px rgb(255 255 255 / 0.55)" });
  const tl = line().fromTo(scan, { y: -20 }, { y: H + 20, duration: 0.85 }, 0).to(scan, { autoAlpha: 0, duration: 0.05 }, 0.85);
  words.forEach((w) => {
    const at = ((w.offsetTop + w.offsetHeight * (0.4 + (0.5 * w.offsetLeft) / W)) / (H + 40)) * 0.85;
    tl.fromTo(w, { opacity: 0.16 }, { opacity: 1, duration: 0.02 }, at)
      .fromTo(w, { boxShadow: "0 0 0 3px rgb(11 31 22 / 0)", backgroundColor: "rgb(255 255 255 / 0)" }, { boxShadow: "0 0 0 3px rgb(11 31 22 / 1)", backgroundColor: "rgb(255 255 255 / 0.75)", duration: 0.02, immediateRender: false }, at)
      .to(w, { boxShadow: "0 0 0 3px rgb(11 31 22 / 0)", backgroundColor: "rgb(255 255 255 / 0)", duration: 0.12 }, at + 0.14);
  });
  return tl;
};

/** Delete a File: the sentence is cut into boxes and shuffled, and the boxes trade places until it reads. */
const unshuffle: Play = (s) => {
  const css = getComputedStyle(s.text);
  const h = parseFloat(css.lineHeight);
  const range = document.createRange();
  range.selectNodeContents(s.text);
  const pad = s.phone ? 8 : 12;
  const cols = s.phone ? 3 : 6;
  const rows = Math.round(s.text.offsetHeight / h); // one line of text to a row, so no box cuts a line in half
  const w = (range.getBoundingClientRect().width + pad * 2) / cols;
  const drop = parseFloat(css.fontSize) * 0.09; // the letters sit low in their line box
  const spot = (i: number) => ({ x: s.text.offsetLeft - pad + (i % cols) * w, y: s.text.offsetTop + drop + Math.floor(i / cols) * h });

  const boxes = Array.from({ length: cols * rows }, (_, i) => {
    const el = add(s, s.text.parentElement!, { width: w, height: h, overflow: "hidden", background: "#1630a4", boxShadow: "inset 0 0 0 1.5px #ffcf24" });
    const copy = s.text.cloneNode(true) as HTMLElement;
    copy.removeAttribute("data-bet");
    el.append(copy);
    gsap.set(copy, { opacity: 1, position: "absolute", left: pad - (i % cols) * w, top: -drop - Math.floor(i / cols) * h, width: s.text.offsetWidth, maxWidth: "none", margin: 0 });
    return el;
  });

  // Boxes are paired off and each pair swaps once, so no place is left empty for long. The shuffle is the same every
  // time: the first one found in which no two boxes that read on from each other still sit side by side.
  let pairs: number[][] = [];
  for (let seed = 1, reads = true; reads && seed < 500; seed++) {
    const key = (i: number) => Math.abs(Math.sin((i + 1) * seed * 12.9898) * 43758.5453) % 1;
    const mixed = boxes.map((_, i) => i).sort((a, b) => key(a) - key(b));
    pairs = Array.from({ length: Math.floor(mixed.length / 2) }, (_, k) => [mixed[2 * k], mixed[2 * k + 1]]);
    const place = boxes.map((_, i) => i);
    pairs.forEach(([a, b]) => ([place[a], place[b]] = [b, a]));
    reads = place.some((at, i) => place[i + 1] === at + 1);
  }
  boxes.forEach((el, i) => gsap.set(el, spot(i)));
  gsap.set(s.text, { opacity: 0 }); // still read out; the boxes draw it until they are all back
  const tl = line();
  pairs.forEach(([a, b], k) => {
    const at = 0.1 + (0.62 * k) / (pairs.length - 1);
    for (const [i, from] of [[a, b], [b, a]]) {
      tl.set(boxes[i], { zIndex: k + 1 }, at)
        .fromTo(boxes[i], spot(from), { ...spot(i), duration: 0.16, ease: "power2.inOut" }, at)
        .to(boxes[i], { background: "#1d3fd0", duration: 0.05 }, at + 0.13);
    }
  });
  // Home: the real sentence takes over in front of the boxes, and the grid fades away behind it.
  return tl
    .set(s.text, { opacity: 1, zIndex: pairs.length + 1 }, 0.92)
    .to(boxes, { autoAlpha: 0, duration: 0.08 }, 0.92);
};

export const hypothesis: Record<string, Play> = {
  brevity: cut,
  "shader-studio": distort,
  "traffic-jam": brake,
  "air-theremin": play,
  "ai-search": retrieve,
  splice: interrupt,
  koigiri: enter,
  plum: overlap,
  "second-tide": rise,
  resibo: read,
  "delete-a-file": unshuffle,
};
