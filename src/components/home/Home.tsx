"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { CROSS_S, crossingTo, DOWN, LINES, pose, seat, setCrossing, span } from "@/components/automation/line";
import { away, DEEP, deep, front, place, shade, shadow, smooth, track, type Orbit } from "@/components/home/orbits";
import { ProjectCircle } from "@/components/ProjectCircle";
import { Nav } from "@/components/site/Nav";
import { Switch } from "@/components/site/Switch";
import { onReveal, transition } from "@/components/site/Transition";
import { TypeRings } from "@/components/site/TypeRings";
import { contactEmail, projects } from "@/data/projects";
import { workflows } from "@/data/workflows";
import { useHydrated, usePhone } from "@/lib/phone";
import { mPx, reduced, useManilaTime, v, vPx } from "@/lib/site";

gsap.registerPlugin(useGSAP, SplitText);

type View = "orbit" | Orbit | "grid" | "list";
const VIEWS: View[] = ["orbit", "spiral", "eclipse", "gyroscope", "grid", "list"];
/** The views that turn, one project at the front. */
const turns = (w: View): w is "orbit" | Orbit => w !== "grid" && w !== "list";
type Pt = { x: number; y: number };
type Disc = { cx: number; cy: number; d: number; blur: number; rot: number; z: number; o: number; tilt?: number };

const N = projects.length;
const STEP = 360 / N; // degrees between neighbours on the ring
const PHONE_ROW = `min(72px, calc((100svh - 210px) / ${N}))`; // list rows shrink so the last one clears the view switch
const ROW = `min(${v(56)}, calc((50svh + ${v(200)} - 72px) / ${N}))`;
const BASE = 400; // every disc is a 400px box moved and scaled by transform only
const deg = Math.PI / 180;

// The orbit, measured from frame 01 (1440 x 900): P(θ) = C + A cos θ + B sin θ, front at θ = 90°.
// Size and blur follow depth (sin θ) through four stops; "near" is where the front disc's neighbours sit, small enough to clear its labels.
const DESK = { C: { x: 740, y: 470 }, A: { x: 507.5, y: -184.2 }, B: { x: 51, y: 141 }, size: [56, 84, 140, 230], blur: [12, 8.3, 2, 0], logo: 238 };
// Phone (frame 10): a flatter ring across the full width, its centre in the orbit box.
const PHONE = { C: { x: 195, y: 162 }, A: { x: 176, y: -10 }, B: { x: 8, y: 66 }, size: [26, 38, 60, 134], blur: [7, 5, 1.5, 0], logo: 150 };
// Where the name (its right edge) and the kind of the picked project sit in each orbit, in frame px.
const LABELS = {
  orbit: { name: 580, kind: 1003, y: 588 },
  spiral: { name: 349, kind: 349, y: 670 },
  eclipse: { name: 708, kind: 732, y: 762 },
  gyroscope: { name: 728, kind: 752, y: 856 },
};
// The inks: the halo of an eclipse and the ribbons between views, where a project's own colour is too dark or too pale.
const HALO: Record<string, string> = { "shader-studio": "#E58A7C", splice: "#9A9A92", plum: "#F0594B", "second-tide": "#7C6840" };
// The average grey of each disc, for the far dots of the spiral that are too small to show the art.
const TONE: Record<string, number> = { plum: 183, brevity: 138, "shader-studio": 120, "traffic-jam": 133, "air-theremin": 84, "ai-search": 230, splice: 86, koigiri: 176, "second-tide": 175, resibo: 218, "delete-a-file": 94 };
const DEPTH = [-1, -0.5, 0.8, 1];
const along = (t: number[], s: number) => {
  for (let i = 1; i < 4; i++) if (s <= DEPTH[i]) return t[i - 1] + ((t[i] - t[i - 1]) * (s - DEPTH[i - 1])) / (DEPTH[i] - DEPTH[i - 1]);
  return t[3];
};
const mod = (a: number, n: number) => ((a % n) + n) % n;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeIO = gsap.parseEase("power2.inOut");
const land = gsap.parseEase("back.out(1.8)");
const TAU = Math.PI * 2;

// Between views the discs whirl round the picked one and are thrown out into the next layout. `spin` is how many turns
// they make on the way, `pull` how far they are drawn in, `turned` when in the flight (0 to 1) the turning is over.
const FLIGHT: Record<View, { spin: number; pull: number; turned: number }> = {
  orbit: { spin: 1, pull: 0.7, turned: 1 },
  spiral: { spin: -1, pull: 0.9, turned: 1 },
  eclipse: { spin: 1, pull: 1, turned: 0.72 },
  gyroscope: { spin: -1, pull: 0.6, turned: 1 },
  grid: { spin: 1, pull: 1, turned: 0.75 },
  list: { spin: 1, pull: 0.4, turned: 1 },
};
const FLIGHT_S = 1.7;
/** On the way between the sides: t is 0 at the ring and 1 at the list; each disc's place in the list, and its size there. */
type Cross = { t: number; rank: number[]; size: number };
/** Each disc's place from the left, which decides the line it lies down on when the page crosses to Automation. */
const ranks = (d: Disc[]) => {
  const order = d.map((_, i) => i).sort((a, b) => d[a].cx - d[b].cx);
  return d.map((_, i) => order.indexOf(i));
};

const INTRO = "I spend my time building creative tools, landing pages, and tactile web software. Have a look around, each project opens up into its own case study.";
const INTRO_PHONE = "Hi, I'm Marione, a design engineer and a full-stack developer. Have a look around, each project opens up into its own case study.";

// Module state outlives client navigation: the loader plays once per visit, the view is remembered.
let loaded = false;
let lastView: View = "orbit";

/**
 * The odometer. Each column is one long strip that only ever rolls forward: the ones column holds 0-100 (shown as
 * their last digit), the tens 0-10, the hundreds 0-1. A 0-9 strip would roll backwards when the count jumps
 * (8 to 3) or wraps (99 to 100), flashing numbers that were never reached.
 */
function Count({ n }: { n: number }) {
  const cols = [
    { at: Math.floor(n / 100), len: 2, on: n >= 100 },
    { at: Math.floor(n / 10), len: 11, on: n >= 10 },
    { at: n, len: 101, on: true },
  ];
  return (
    <span className="inline-flex tabular-nums" aria-hidden>
      {cols.map((c, i) => (
        <span key={i} className="block overflow-hidden" style={{ height: "1em", width: c.on ? "0.6em" : 0 }}>
          <span data-strip className="block" style={{ transform: `translateY(${(-c.at * 100) / c.len}%)`, transition: "transform 0.5s cubic-bezier(0.16,1,0.3,1)" }}>
            {Array.from({ length: c.len }, (_, d) => (
              <span key={d} className="block leading-none" style={{ height: "1em" }}>
                {d % 10}
              </span>
            ))}
          </span>
        </span>
      ))}
      <span className="leading-none">%</span>
    </span>
  );
}

/** A curly bracket from the Final screens, the shape that frames whatever is picked. */
export function Brace({ side, style, className }: { side: "l" | "r"; style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 95 560" preserveAspectRatio="none" className={className} style={style} aria-hidden>
      <path d={side === "l" ? "M95 0C0 84 0 476 95 560H52.25C23.75 453.6 23.75 106.4 52.25 0H95Z" : "M0 0C95 84 95 476 0 560H42.75C71.25 453.6 71.25 106.4 42.75 0H0Z"} fill="#000" />
    </svg>
  );
}

/**
 * The home page, frames 00-05 and 10-11. One set of live discs plays every part: the loader draws the ring
 * the discs then ride in on; Orbit turns them around the type logo (wheel, swipe, or the list on the left);
 * Grid and List send the same discs flying to their new places; a click flies the disc into its case study.
 */
export function Home() {
  const root = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const hydrated = useHydrated();
  const time = useManilaTime();
  const router = useRouter();
  const [came] = useState(() => crossingTo("home")); // from Automation: this page opens on its lines and tips them back into discs
  const [side, setSide] = useState(came !== null); // the page is wearing the Automation side
  const [view, setView] = useState<View>(came ? "orbit" : lastView);
  const [sel, setSel] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [pct, setPct] = useState(0);
  const [intro, setIntro] = useState(false); // the loader is playing
  const [loaderGone, setLoaderGone] = useState(false); // its DOM is only needed on the first landing

  // Everything the frame loop reads; refs so the loop never restarts.
  const arriving = useRef<gsap.core.Timeline | null>(null);
  const leaving = useRef(false);
  const live = useRef({
    view: view as View,
    cross: (came && { t: came.far ? DOWN : 1, rank: [], size: came.far ? 0.01 : 1 }) as Cross | null, // on the way between the sides
    rot: 0, // the ring's turn, in projects: disc i sits at 90° + (i - rot) * STEP
    want: 0, // where the turn is heading; rot follows it on a spring that never jumps in speed
    vel: 0,
    pace: 6, // how quickly it follows
    loose: false, // the wheel has it: it glides, and picks a project only once it has almost stopped
    wheelAt: 0,
    dir: 1,
    ride: false, // the first arrival: the discs run round the ring the loader has drawn, instead of whirling
    hub: 0, // the disc the others whirl round between views
    swing: Array(N).fill(0) as number[], // how far each turns on the way
    aim: Array(N).fill(0) as number[], // the bearing it was thrown at
    seen: Array(N).fill(0) as number[], // how far each was at the last frame
    trail: projects.map(() => [] as { x: number; y: number; w: number; t: number }[]),
    shade: Array(N).fill(0) as number[], // eclipse: the shadow on each disc
    hover: null as number | null,
    sel: 0,
    enter: Array(N).fill(1) as number[], // 0..1 per disc: riding in along the ring
    mix: Array(N).fill(1) as number[], // 0..1 per disc: travelled from `from` to the current view
    from: [] as Disc[],
    cur: [] as Disc[],
    vis: Array(N).fill(1) as number[], // list view: only the picked disc shows
    follow: { x: 0, y: 0 } as Pt,
    pointer: null as Pt | null,
    cells: [] as DOMRect[],
    rows: [] as DOMRect[],
    listMark: null as DOMRect | null, // the List switch: the discs leaving for the list gather at its bottom-right corner
    toList: false, // true from the switch into list until the first row is hovered
    box: null as DOMRect | null,
    // Each disc chases the ring on a spring of its own, so a turn ripples through them and overshoots a little.
    spin: Array(N).fill(0) as number[],
    pressed: null as number | null, // the disc under a held button
    armed: null as number | null, // the disc that was already settled at the front when the press began
    auto: false, // the auto turn is carrying the ring; any steering takes over
    squeeze: Array(N).fill(1) as number[], // 1 at rest, dips while pressed; scales about the disc's centre
    spinV: Array(N).fill(0) as number[],
    drag: null as { i: number; x: number; y: number; x0: number; y0: number; moved: boolean; id: number; vel: number; t: number; done: boolean } | null,
    idle: 0,
    progress: 0,
  });
  const discs = useRef<(HTMLAnchorElement | null)[]>([]);
  const hz = useRef<{ back: SVGPathElement | null; front: SVGPathElement | null; prog: SVGPathElement | null; svg: SVGSVGElement | null }>({ back: null, front: null, prog: null, svg: null });
  const focus = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const shades = useRef<SVGSVGElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const braces = useRef<HTMLDivElement>(null);
  const flood = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const braceAt = useRef<{ x: number; y: number; h: number } | null>(null);

  /* ------------------------------------------------------------ geometry */

  const geo = () => (innerWidth < 768 ? PHONE : DESK);
  /** The phone ring's unit: the frame's own, shrunk when the box is short (tall tablets, small phones). */
  const phoneM = () => {
    const b = live.current.box;
    return b ? Math.min(mPx(), b.height / 305) : mPx();
  };
  /** Stage units -> viewport px. Desktop: the 1440 x 900 frame centred; phone: the orbit box. */
  const map = (x: number, y: number): Pt => {
    const L = live.current;
    if (innerWidth < 768) {
      const m = phoneM();
      const b = L.box;
      return { x: (b?.left ?? 0) + (b ? (b.width - 390 * m) / 2 : 0) + x * m, y: (b?.top ?? 0) + y * m };
    }
    const k = vPx();
    // The page's width, not the window's: the scrollbar gutter is kept.
    const W = root.current?.clientWidth ?? innerWidth;
    const H = root.current?.clientHeight ?? innerHeight;
    return { x: W / 2 + (x - 720) * k, y: H / 2 + (y - 450) * k };
  };
  const unit = () => (innerWidth < 768 ? phoneM() : vPx());
  const orbitAt = (deg_: number) => {
    const g = geo();
    const t = deg_ * deg;
    return { p: map(g.C.x + g.A.x * Math.cos(t) + g.B.x * Math.sin(t), g.C.y + g.A.y * Math.cos(t) + g.B.y * Math.sin(t)), s: Math.sin(t) };
  };

  /** Where disc i belongs in the current view, this frame. */
  const target = (i: number, now: number): Disc => {
    const L = live.current;
    const k = unit();
    if (L.view === "grid" && L.cells[i]) {
      const r = L.cells[i];
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, d: Math.min(r.width, r.height), blur: 0, rot: 0, z: 30, o: 1 };
    }
    if (L.view === "list") {
      const d = (innerWidth < 768 ? 176 : 215) * k * L.vis[i];
      // Desktop: on the switch into list the discs fold into the bottom-right of the List switch; hovering is as before.
      const m = innerWidth < 768 || !L.toList ? null : L.listMark;
      const home = m ? { x: m.right, y: m.bottom - 4 } : L.follow;
      const v = L.vis[i];
      return { cx: lerp(home.x, L.follow.x, v), cy: lerp(home.y, L.follow.y, v), d, blur: 0, rot: (1 - L.vis[i]) * -90, z: 30 + Math.round(L.vis[i] * 10), o: 1 };
    }
    const e = L.enter[i];
    if (L.view !== "orbit" && turns(L.view)) {
      const s = place(L.view, innerWidth < 768, i, N, L.rot, reduced() ? 0 : now);
      const c = map(s.x, s.y);
      return { cx: c.x, cy: c.y, d: s.d * k * Math.min(1, e * 1.5), blur: (s.blur * BASE) / s.d, rot: 0, z: s.z, o: s.o };
    }
    const a = 90 + (i - L.spin[i]) * STEP - (1 - e) * 300;
    const { p, s } = orbitAt(a);
    const g = geo();
    // A slow bob and breath that fades to nothing at the front, so the picked disc rests dead centre.
    const free = reduced() ? 0 : Math.min(1, (1 - s) * 1.5);
    const bob = Math.sin(now * 1.3 + i * 1.9) * 5 * k * free;
    const sway = Math.cos(now * 0.9 + i * 2.7) * 3 * k * free;
    const d = along(g.size, s) * k * Math.min(1, e * 2.5) * (1 + 0.025 * free * Math.sin(now * 1.7 + i));
    return { cx: p.x + sway, cy: p.y + bob, d, blur: along(g.blur, s), rot: 0, z: s < 0 ? 10 + Math.round((s + 1) * 4) : 30 + Math.round(s * 9), o: 1 };
  };

  /** Disc i on its way to the Automation side: it flies to its line, rolling, and tips over until only its edge shows. */
  const crossed = (i: number, c: Disc, X: Cross): Disc => {
    const s = seat(X.rank[i], N, root.current?.clientWidth ?? innerWidth, innerHeight);
    const { fly: k, tilt } = pose(X.t, s.line);
    const roll = X.rank[i] < N / 2 ? -150 : 150;
    return { cx: lerp(c.cx, s.x, k), cy: lerp(c.cy, s.y, k), d: lerp(c.d, s.d, k) * X.size, blur: c.blur * (1 - k), rot: c.rot + roll * k, z: k > 0.1 ? 30 : c.z, o: lerp(c.o, 1, k), tilt };
  };

  /** Disc i on its way between two views: round the picked disc, drawn in, then thrown out to where it belongs. */
  const fly = (i: number, t: Disc, m: number, { from: a, to: b, k: e }: { from: Disc; to: Disc; k: number }): Disc => {
    const L = live.current;
    const f = L.from[i];
    const s = FLIGHT[L.view];
    const k = unit();
    const go = easeIO(m);
    const mid = Math.sin(Math.PI * m) ** 2; // 0 at both ends, 1 half way
    const base = { rot: lerp(f.rot, t.rot, go), blur: m < 0.8 ? 0 : t.blur, // one change, not one a frame: a filter is the dearest thing to redraw
      o: Math.max(lerp(f.o, t.o, go), Math.min(1, mid * 1.6)) };
    if (i === L.hub) return { ...base, cx: lerp(f.cx, t.cx, go), cy: lerp(f.cy, t.cy, go), d: lerp(f.d, t.d, go), z: 30 };
    const x0 = f.cx - a.cx;
    const y0 = f.cy - a.cy;
    const x1 = t.cx - b.cx;
    const y1 = t.cy - b.cy;
    const r0 = Math.hypot(x0, y0);
    const r1 = Math.hypot(x1, y1);
    // Leaving the list they all start from one point, so each takes a bearing of its own.
    const a0 = r0 > 2 ? Math.atan2(y0, x0) : (i / N) * TAU;
    const a1 = r1 > 2 ? Math.atan2(y1, x1) : a0;
    if (m > 0 && !L.swing[i]) {
      L.aim[i] = a1;
      L.swing[i] = mod(a1 - a0, TAU) + (s.spin < 0 ? -TAU : r1 > 2 ? 0 : TAU * s.spin);
      if (Math.abs(L.swing[i]) < Math.PI) L.swing[i] += Math.sign(s.spin) * TAU; // never less than half a turn
    }
    const drift = mod(a1 - L.aim[i] + Math.PI, TAU) - Math.PI; // the place it is going to keeps moving a little
    const turned = easeIO(Math.min(1, m / s.turned));
    const at = a0 + (L.swing[i] + drift) * turned;
    const near = (innerWidth < 768 ? 78 : 170) + (i % 4) * (innerWidth < 768 ? 14 : 44);
    const far = lerp(lerp(r0, r1, go), near * k, mid * s.pull);
    const depth = Math.sin(at) * mid;
    return {
      ...base,
      cx: lerp(a.cx, b.cx, e) + Math.cos(at) * far,
      cy: lerp(a.cy, b.cy, e) + Math.sin(at) * far * (1 - 0.4 * mid), // the whirl lies tilted, so half of it passes behind
      d: lerp(lerp(f.d, t.d, go), (innerWidth < 768 ? 46 : 104) * k, mid * 0.85) * (1 + 0.3 * depth),
      z: mid < 0.15 ? (m > 0.5 ? t.z : f.z) : depth > 0 ? 37 : 12,
    };
  };

  /** Disc i on the first arrival: out from the front, where the loader's line closed, and along that line to its place; the picked one goes all the way round. */
  const ride = (i: number, t: Disc, m: number): Disc => {
    const L = live.current;
    const g = geo();
    const e = easeIO(m);
    const lap = (mod(i - L.hub, N) || N) * STEP;
    const { p, s } = orbitAt(90 + (i - L.spin[i]) * STEP - lap * (1 - e));
    const home = smooth((m - 0.8) / 0.2);
    const d = along(g.size, s) * unit() * lerp(0.5, 1, e) * smooth(m * 5);
    return { cx: lerp(p.x, t.cx, home), cy: lerp(p.y, t.cy, home), d: lerp(d, t.d, home), blur: m < 0.8 ? 0 : t.blur, rot: 0, z: s < 0 ? 10 + Math.round((s + 1) * 4) : 30 + Math.round(s * 9), o: 1 };
  };

  /** The ribbons of ink the discs leave between views, and the ring that opens when they are thrown. Overlaps multiply, as in print. */
  const paint = (now: number) => {
    const L = live.current;
    const cv = ink.current;
    const g = cv?.getContext("2d");
    if (!cv || !g || !L.trail.some((t) => t.length)) return;
    const res = 1; // shortcut: ribbons are drawn at 1x, soft on dense screens; raise it if that ever shows
    const W = Math.round(cv.clientWidth * res);
    const H = Math.round(cv.clientHeight * res);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.scale(res, res);
    // On the ring they all run in one lane, so each paints over the one ahead; anywhere else the inks mix.
    g.globalCompositeOperation = L.ride ? "source-over" : "multiply";
    const life = L.ride ? 700 : 460;
    L.trail.forEach((all, i) => {
      const t = all.filter((q) => now - q.t < life);
      L.trail[i] = t;
      if (t.length < 3) return;
      g.fillStyle = HALO[projects[i].slug] ?? projects[i].color;
      g.beginPath();
      const edge = (j: number, s: number) => {
        const p = t[j];
        const u = t[Math.max(0, j - 1)];
        const n = t[Math.min(t.length - 1, j + 1)];
        const l = Math.hypot(n.x - u.x, n.y - u.y) || 1;
        const w = p.w * (1 - (now - p.t) / life) * s;
        return { x: p.x - ((n.y - u.y) / l) * w, y: p.y + ((n.x - u.x) / l) * w };
      };
      // Up one side and down the other, curving through the points so a slow frame leaves no corners.
      const line = [...t.map((_, j) => edge(j, 1)), ...t.map((_, j) => edge(t.length - 1 - j, -1))];
      line.forEach((p, j) => {
        const n = line[j + 1] ?? p;
        g.quadraticCurveTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
      });
      g.fill();
    });
    const from = L.ride ? 0.76 : 0.5; // on the ring it opens as the picked disc comes home
    const q = (L.mix[L.hub] - from) / (1 - from);
    if (q > 0 && q < 1) {
      const c = L.cur[L.hub];
      const out = 1 - (1 - q) ** 3;
      g.strokeStyle = HALO[projects[L.hub].slug] ?? projects[L.hub].color;
      const small = innerWidth < 768;
      g.lineWidth = (small ? 16 : 46) * unit() * (1 - q) ** 1.5;
      g.beginPath();
      g.arc(c.cx, c.cy, c.d / 2 + out * (small ? 300 : 620) * unit(), 0, TAU);
      g.stroke();
    }
  };

  /** The ring's paths in viewport px: the full ellipse, its front half (drawn over the logo) and the loader's progress. */
  const drawRing = (now = 0) => {
    const { back, front: near, prog, svg } = hz.current;
    if (!back || !near || !prog || !svg) return;
    svg.setAttribute("viewBox", `0 0 ${svg.clientWidth} ${svg.clientHeight}`);
    const { view, rot: turned, cross: X } = live.current;
    if (X?.rank.length) {
      // The lines the discs lie down on: first as wide as the discs, then as wide as the list.
      const W = svg.clientWidth;
      const edge = innerWidth < 768 ? 16 : 20 * vPx();
      let d = "";
      for (let i = 0; i < LINES; i++) {
        const { a, b, y } = span(X.t, i, N, W, innerHeight, edge, X.size);
        if (b - a > 0.5) d += `M${a.toFixed(1)} ${Math.round(y) + 0.5}H${b.toFixed(1)}`; // on whole pixels, like the list's own
      }
      near.setAttribute("d", d);
      if (!turns(view)) back.setAttribute("d", "");
      return;
    }
    if (view !== "orbit" && turns(view)) {
      const o = map(0, 0);
      const k = unit();
      const line = (pts: Pt[]) => pts.map((p, j) => `${j ? "L" : "M"}${(o.x + p.x * k).toFixed(1)} ${(o.y + p.y * k).toFixed(1)}`).join("");
      const t = track(view, innerWidth < 768, turned, now);
      back.setAttribute("d", line(t.back));
      near.setAttribute("d", line(t.front));
      return;
    }
    const pts = (a0: number, a1: number) => {
      let d = "";
      for (let k = 0; k <= 160; k++) {
        const { p } = orbitAt(a0 + ((a1 - a0) * k) / 160);
        d += `${k ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
      return d;
    };
    back.setAttribute("d", pts(0, 360) + "Z");
    near.setAttribute("d", pts(0, 180));
    prog.setAttribute("d", pts(90, 450));
  };

  /** Measure the layout boxes the discs fly to: orbit box (phone), grid cells, list rows. */
  const measure = () => {
    const L = live.current;
    const el = root.current;
    if (!el) return;
    L.box = el.querySelector("[data-orbit-box]")?.getBoundingClientRect() ?? null;
    L.cells = [...el.querySelectorAll("[data-cell]")].map((c) => c.getBoundingClientRect());
    L.rows = [...el.querySelectorAll("[data-row]")].map((c) => c.getBoundingClientRect());
    L.listMark = el.querySelector('button[data-cursor="list"]')?.getBoundingClientRect() ?? null;
    el.style.setProperty("--pm", `${phoneM()}px`); // the phone ring's unit, for the logo and focus rings
    drawRing();
  };

  /* ------------------------------------------------------------ the frame loop */

  // A layout effect: coming from Automation, the first paint must already show its lines.
  useLayoutEffect(() => {
    const L = live.current;
    measure();
    const now0 = performance.now();
    L.cur = projects.map((_, i) => target(i, 0));
    if (L.mix.every((m) => m === 1)) L.from = L.cur.map((d) => ({ ...d }));
    if (L.cross) L.cross.rank = ranks(L.cur);
    let last = performance.now();

    const frame = () => {
      const tNow = performance.now();
      const gap = tNow - last;
      const dt = Math.min(0.05, gap / 1000);
      last = tNow;
      const now = (tNow - now0) / 1000;
      const r = reduced();

      // List: the picked disc trails the pointer (desktop) or sits beside the picked row (phone).
      if (L.view === "list") {
        const k = unit();
        let goal: Pt;
        if (innerWidth < 768) {
          const row = L.rows[L.sel];
          goal = row ? { x: row.left + 274 * k, y: Math.max(row.top + row.height / 2, L.rows[0].top + 88 * k) } : L.follow;
        } else if (L.pointer) {
          const off = (215 / 2 + 22) * k; // the disc's radius plus a small gap, so it never sits under the pointer
          const W = root.current?.clientWidth ?? innerWidth;
          const H = root.current?.clientHeight ?? innerHeight;
          goal = {
            x: L.pointer.x + off + off > W ? L.pointer.x - off : L.pointer.x + off,
            y: L.pointer.y + off + off > H ? L.pointer.y - off : L.pointer.y + off,
          };
        } else goal = L.follow;
        const on = innerWidth < 768 || L.hover !== null;
        // A disc that appears starts at the pointer rather than gliding in from where the last one left.
        const f = r || (on && Math.max(...L.vis) < 0.05) ? 1 : 1 - Math.pow(0.0008, dt);
        L.follow = { x: lerp(L.follow.x, goal.x, f), y: lerp(L.follow.y, goal.y, f) };
        for (let i = 0; i < N; i++) {
          const want = on && i === L.sel ? 1 : 0;
          L.vis[i] = r ? want : lerp(L.vis[i], want, 1 - Math.pow(0.001, dt));
        }
      }

      // Orbit: the auto turn, one project every 5.5 s while nobody is steering.
      if (turns(L.view) && !r) {
        L.idle = L.cross || L.mix.some((m) => m < 1) ? 0 : L.idle + dt;
        if (L.idle > 5.5 && L.hover === null && !L.drag && L.enter[N - 1] === 1 && !document.hidden) {
          L.idle = 0;
          turnTo(Math.round(L.rot) + 1, 2.8);
          L.auto = true;
        }
      }

      // The turn: one critically damped spring, so speed only ever changes gradually, through scrolling and settling alike.
      if (L.drag?.moved && !L.drag.done) {
        L.want = L.rot;
        L.vel = 0;
      } else if (!r) {
        if (L.loose && tNow - L.wheelAt > 140 && Math.abs(L.vel) < 0.3) {
          L.loose = false;
          L.want = Math.round(L.want + 0.2 * L.dir); // past a third of the way it carries on, short of it it falls back
          L.pace = 3.4;
        }
        for (let n = 0, h = dt / 4; n < 4; n++) {
          L.vel += (L.pace * L.pace * (L.want - L.rot) - 2 * L.pace * L.vel) * h;
          L.rot += L.vel * h;
        }
      }

      // Springs, each a touch different, so a turn ripples through the ring.
      for (let i = 0; i < N; i++) {
        if (r) {
          L.spin[i] = L.rot;
          L.spinV[i] = 0;
          continue;
        }
        const kS = 170 + ((i * 37) % 70);
        const c = 2 * Math.sqrt(kS) * 0.85;
        for (let n = 0, h = dt / 3; n < 3; n++) {
          L.spinV[i] += ((L.rot - L.spin[i]) * kS - L.spinV[i] * c) * h;
          L.spin[i] += L.spinV[i] * h;
        }
      }

      const hub = L.mix.some((m) => m < 1) ? { from: L.from[L.hub], to: target(L.hub, now), k: easeIO(Math.min(1, L.mix[L.hub])) } : null;
      for (let i = 0; i < N; i++) {
        const el = discs.current[i];
        if (!el) continue;
        const t = target(i, now);
        const m = L.mix[i];
        const own =
          m >= 1 || !hub
            ? t
            : L.ride
              ? ride(i, t, m)
              : fly(i, t, m, hub);
        const c = L.cross ? crossed(i, own, L.cross) : own;
        const was = L.cur[i];
        L.cur[i] = c;
        L.squeeze[i] = r ? 1 : lerp(L.squeeze[i], L.pressed === i ? 0.95 : 1, 1 - Math.pow(0.0001, dt));
        const sd = c.d * L.squeeze[i];
        // In flight a disc stretches along its way, like a drop.
        const vx = c.cx - was.cx;
        const vy = c.cy - was.cy;
        const long = m < 1 ? 1 + Math.min(0.32, (Math.hypot(vx, vy) / Math.max(dt, 0.004) / unit()) * 0.00012) : 1;
        const way = long > 1.01 ? Math.atan2(vy, vx) : 0;
        const sc = Math.max(0.0001, sd / BASE);
        // Never quite flat: Chrome paints nothing for a disc that first shows with no height, and does not come back to it.
        el.style.transform = `translate3d(${c.cx}px, ${c.cy}px, 0) scale(1, ${Math.max(0.002, c.tilt ?? 1)}) rotate(${way}rad) scale(${sc * long}, ${sc / long}) rotate(${c.rot * deg - way}rad) translate(-50%, -50%)`;
        if (m > 0 && m < 1 && !r) {
          // After a slow frame the ring's paint is filled in along the ring, so it never cuts across.
          const steps = L.ride ? Math.max(1, Math.ceil((m - L.seen[i]) / 0.012)) : 1;
          for (let n = 1; n <= steps; n++) {
            const c1 = n < steps ? ride(i, t, lerp(L.seen[i], m, n / steps)) : c;
            L.trail[i].push({ x: c1.cx, y: c1.cy, w: Math.min(c1.d * 0.3, (innerWidth < 768 ? 13 : 34) * unit()) * c1.o, t: tNow - gap * (1 - n / steps) });
          }
        }
        L.seen[i] = m < 1 ? m : 0;
        el.style.setProperty("--blur", `${c.blur > 4 ? Math.round(c.blur) : Math.round(c.blur * 2) / 2}px`); // in steps; the filter's own transition smooths them
        el.style.zIndex = String(c.z);
        // Spiral: a disc on its way out fades over white, not over the line it covers; the white itself goes only at the very end.
        const solid = L.view === "spiral" ? Math.min(1, c.o * 5) : c.o;
        el.style.opacity = c.d < 1 ? "0" : solid.toFixed(3);
        el.style.background = solid > c.o ? "#fff" : "";
        (el.firstElementChild as HTMLElement).style.opacity = solid > c.o ? (c.o / solid).toFixed(3) : "";
        el.style.visibility = c.o < 0.01 ? "hidden" : ""; // faded out: not there to click either
        const lit = L.hover ?? L.sel;
        // Orbit: the front disc and the one under the pointer both show their colour; elsewhere the lit one.
        el.dataset.grey = L.view === "list" || (L.cross && L.cross.t > 0.08) || (m > 0 && m < 0.86) || i === lit || (turns(L.view) && (i === L.sel || i === L.hover)) || (L.view === "eclipse" && Math.abs(away(i, L.rot, N)) < 0.8) ? "0" : "1";
        // Eclipse: the shadow grows as a disc lands on the line, rides on it, and slips off when it leaves for another view.
        const path = shades.current?.children[i];
        if (path) {
          L.shade[i] = L.view === "eclipse" ? shadow(i, N, L.rot, r ? 0 : now) * smooth((m - 0.72) / 0.28) : lerp(L.shade[i], 0, r ? 1 : 1 - Math.pow(0.001, dt));
          path.setAttribute("d", Math.abs(L.shade[i]) > 0.003 ? shade(c.cx, c.cy, sd / 2 + 0.7, L.shade[i]) : "");
          path.setAttribute("opacity", c.o.toFixed(3));
        }
      }

      paint(tNow);

      // What waits for the discs: the line draws itself as they are thrown out, then the focus rings and braces close in.
      const m = Math.min(1, L.mix[L.hub]);
      const drawn = L.cross ? `${1 - smooth(L.cross.t / 0.35)} 1` : m < 1 && !L.ride ? `${smooth((m - 0.4) / 0.6)} 1` : "";
      for (const path of [hz.current.back, hz.current.front]) {
        const dash = L.cross && path === hz.current.front ? "" : drawn; // while crossing, the front path holds the list's lines
        if (path && path.style.strokeDasharray !== dash) path.style.strokeDasharray = dash;
      }
      const shut = L.ride ? 0.84 : 0.72;
      if (focus.current) (focus.current.firstElementChild as HTMLElement).style.scale = m < 1 ? String(m < shut ? 0 : land((m - shut) / (1 - shut))) : "";
      if (braces.current) braces.current.style.opacity = m < 0.85 ? "0" : "1";

      if (L.view === "spiral" && dots.current) {
        const small = innerWidth < 768;
        const o = map(0, 0);
        const k = unit();
        for (let j = 0; j < DEEP; j++) {
          const s = deep(small, j, N, L.rot, r ? 0 : now);
          const el = dots.current.children[j] as HTMLElement;
          const g = TONE[projects[s.i].slug] ?? 150;
          el.style.transform = `translate3d(${o.x + s.x * k}px, ${o.y + s.y * k}px, 0) scale(${(s.d * k * 1.12 * smooth((m - 0.6) / 0.4)) / 40}) translate(-50%, -50%)`;
          el.style.color = `rgb(${g} ${g} ${g})`;
        }
      }

      if (logo.current) {
        const c = innerWidth < 768 ? map(195, 122) : map(740, 450);
        logo.current.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
      }
      // The orbit's front spot: its focus rings.
      if (focus.current) {
        const other = L.view !== "orbit" && turns(L.view) ? front(L.view, innerWidth < 768) : null;
        const f = other ? map(other.x, other.y) : orbitAt(90).p;
        if (L.cross) (focus.current.firstElementChild as HTMLElement).style.scale = String(1 - smooth(L.cross.t / 0.22));
        focus.current.style.transform = `translate3d(${f.x}px, ${f.y}px, 0)`;
        // In the other orbits the dot goes round once per project, and the rings let go of a disc that is leaving.
        const p = L.rot;
        const between = Math.abs(p - Math.round(p));
        const total = L.view === "eclipse" ? 1 - smooth((0.5 - between) / 0.24) : 0;
        const next = projects[mod(Math.ceil(p), N)];
        const glow = HALO[next.slug] ?? next.color;
        (focus.current.firstElementChild as HTMLElement).style.opacity = other && L.view !== "eclipse" ? String(1 - smooth(between / 0.3)) : "";
        if (dot.current) {
          dot.current.style.rotate = `${mod(p, 1) * 360}deg`;
          (dot.current.firstElementChild as HTMLElement).style.background = gsap.utils.interpolate("#000000", glow, total);
        }
        const halo = shades.current?.lastElementChild;
        if (halo) {
          halo.setAttribute("opacity", total.toFixed(3));
          if (other && total > 0) {
            halo.setAttribute("cx", String(f.x));
            halo.setAttribute("cy", String(f.y));
            halo.setAttribute("r", String((other.d / 2 + 2) * unit()));
            halo.setAttribute("stroke", glow);
          }
        }
        if (L.view === "gyroscope" || L.cross) drawRing(r ? 0 : now);
      }
      // Grid: the braces close around the hovered disc.
      if (braces.current && L.view === "grid") {
        const c = L.cur[L.hover ?? L.sel];
        const h = c.d * 1.08;
        const w = (h * 95) / 560;
        const [bl, br] = braces.current.children as unknown as HTMLElement[];
        const f = r ? 1 : 1 - Math.pow(0.0005, dt);
        const cur = braceAt.current ?? { x: c.cx, y: c.cy, h };
        const nx = { x: lerp(cur.x, c.cx, f), y: lerp(cur.y, c.cy, f), h: lerp(cur.h, h, f) };
        braceAt.current = nx;
        const gap = nx.h * 0.06;
        bl.style.transform = `translate3d(${nx.x - nx.h / 2 - w - gap}px, ${nx.y - nx.h / 2}px, 0)`;
        br.style.transform = `translate3d(${nx.x + nx.h / 2 + gap}px, ${nx.y - nx.h / 2}px, 0)`;
        bl.style.width = br.style.width = `${w}px`;
        bl.style.height = br.style.height = `${nx.h}px`;
      }

      const s = mod(Math.round(L.rot), N);
      if (turns(L.view) && s !== L.sel) {
        L.sel = s;
        setSel(s);
      }
    };
    if (L.cross) frame();
    gsap.ticker.add(frame);
    const ro = () => {
      measure();
      requestAnimationFrame(measure);
    };
    addEventListener("resize", ro);
    // The page box changes without a resize too (a scrollbar leaving after a route change): redraw the ring with it.
    const obs = new ResizeObserver(ro);
    if (root.current) obs.observe(root.current);
    document.fonts?.ready.then(measure);
    return () => {
      gsap.ticker.remove(frame);
      removeEventListener("resize", ro);
      obs.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------ steering */

  function turnTo(goal: number, pace = 4.6 / (1 + 0.1 * Math.abs(goal - live.current.rot))) {
    const L = live.current;
    L.want = goal;
    L.pace = pace;
    L.loose = L.auto = false;
    if (reduced()) L.rot = goal;
  }
  /** Bring project i to the front by the short way round. */
  const pick = (i: number) => {
    const L = live.current;
    L.idle = 0;
    if (!turns(L.view)) {
      L.sel = i;
      setSel(i);
      return;
    }
    const base = Math.round(L.rot);
    let diff = mod(i - mod(base, N), N);
    if (diff > N / 2) diff -= N;
    turnTo(base + diff);
  };

  // Wheel and trackpad push the ring (the home page does not scroll); the frame loop glides it and settles it at the very end.
  useEffect(() => {
    const el = root.current!;
    const wheel = (e: WheelEvent) => {
      const L = live.current;
      if (!turns(L.view) || reduced()) return;
      e.preventDefault();
      const push = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 0.0032;
      if (!push) return;
      L.idle = 0;
      L.want += push;
      L.dir = Math.sign(push);
      L.wheelAt = performance.now();
      L.pace = 5;
      L.loose = true;
      L.auto = false;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    // A press released outside the stage still lets its disc go.
    const release = () => (live.current.pressed = null);
    addEventListener("pointerup", release);
    return () => {
      removeEventListener("pointerup", release);
      el.removeEventListener("wheel", wheel);
    };
  }, []);

  // Grab a sphere and pull it round the ring; let go and the nearest project springs to the front.
  const down = (e: PointerEvent) => {
    const L = live.current;
    const hit = (e.target as Element).closest("a.disc");
    const i = discs.current.indexOf(hit as HTMLAnchorElement);
    if (e.button === 0 && i >= 0) L.pressed = i;
    if (turns(L.view)) {
      L.idle = 0;
      // The front disc opens, even while the ring settles from the visitor's own drag or scroll; one the auto turn is carrying there is still just being picked.
      L.armed = i >= 0 && i === L.sel && !(L.auto && Math.abs(L.want - L.rot) > 0.02) ? i : null;
    }
    if (!turns(L.view) || e.button !== 0 || i < 0) return;
    L.drag = { i, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId, vel: 0, t: e.timeStamp, done: false };
  };
  const move = (e: PointerEvent) => {
    const L = live.current;
    if (e.pointerType === "mouse") L.pointer = { x: e.clientX, y: e.clientY };
    if (turns(L.view)) L.idle = 0; // the ring holds still while someone is using the page
    const D = L.drag;
    if (!D || D.done) return;
    // The release went missing (let go outside the page, a lost capture): end the press instead of dragging on hover.
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return up();
    // A click wobbles a few px; only a real pull turns the ring.
    if (!D.moved && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) > 12) {
      D.moved = true;
      // Captured only once it is a drag, so a plain click still lands on the disc.
      root.current?.setPointerCapture(D.id);
      root.current?.setAttribute("data-dragging", "");
      L.loose = L.auto = false;
      L.idle = 0;
    }
    if (!D.moved) return;
    // The hand's travel along the ring's tangent at the held disc, in stage units, becomes the turn.
    const g = geo();
    const k = unit();
    const small = innerWidth < 768;
    const dx = (e.clientX - D.x) / k;
    const dy = (e.clientY - D.y) / k;
    D.x = e.clientX;
    D.y = e.clientY;
    const prev = L.rot;
    if (L.view !== "orbit" && turns(L.view)) {
      // The way the held disc would go by itself; the one resting in the middle has no way of its own, so it goes left.
      const a = place(L.view, small, D.i, N, L.rot - 0.05, 0);
      const b = place(L.view, small, D.i, N, L.rot + 0.05, 0);
      let t = { x: (b.x - a.x) * 10, y: (b.y - a.y) * 10 };
      const far = Math.hypot(t.x, t.y);
      if (far < 30 || far > 1500) t = { x: small ? -140 : -330, y: 0 };
      const l = Math.hypot(t.x, t.y);
      L.rot += (dx * t.x + dy * t.y) / (l * gsap.utils.clamp(small ? 90 : 220, small ? 160 : 380, l)); // never so far that a pull across a disc falls short
    } else {
      const th = (90 + (D.i - L.rot) * STEP) * deg;
      const tx = -g.A.x * Math.sin(th) + g.B.x * Math.cos(th);
      const ty = -g.A.y * Math.sin(th) + g.B.y * Math.cos(th);
      const len = Math.hypot(tx, ty);
      // Where the ring runs steep and short (its ends) a floor on the length keeps the turn from racing.
      const dTheta = (dx * tx + dy * ty) / (len * Math.max(len, small ? 120 : 380));
      L.rot -= dTheta / deg / STEP;
    }
    const dt = Math.max(1, e.timeStamp - D.t) / 1000;
    D.vel = lerp(D.vel, (L.rot - prev) / dt, 0.4);
    D.t = e.timeStamp;
  };
  const up = () => {
    const L = live.current;
    L.pressed = null;
    const D = L.drag;
    if (!D || D.done) return; // pointerup and the lost capture after it both land here
    D.done = true;
    root.current?.removeAttribute("data-dragging");
    if (D.moved) {
      // Release: hand the held disc back to its spring with the hand's speed, and snap to the nearest project.
      const flick = performance.now() - D.t < 90 ? gsap.utils.clamp(-4, 4, D.vel) : 0; // held still before letting go: no throw
      L.spinV[D.i] = L.vel = flick;
      // The project nearest the front, never one past it; in the other orbits a short flick is enough.
      turnTo(Math.round(L.rot + (L.view === "orbit" ? 0 : gsap.utils.clamp(-0.45, 0.45, flick * 0.12))));
    }
    setTimeout(() => (L.drag = null), 0); // the click after a drag still sees it
    L.idle = 0;
  };

  /** Open project i: its disc flies from where it sits into the case study. */
  const open = (i: number, e?: MouseEvent) => {
    const L = live.current;
    const c = L.cur[i];
    const p = projects[i];
    const href = `/work/${p.slug}`;
    if (e) e.preventDefault();
    if (!transition({ kind: "fly", href, slug: p.slug, from: { x: c.cx - c.d / 2, y: c.cy - c.d / 2, s: c.d }, grey: discs.current[i]?.dataset.grey === "1" })) location.href = href;
  };
  const onDisc = (i: number, e: MouseEvent) => {
    const L = live.current;
    if (L.drag?.moved) return e.preventDefault();
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    // A mouse click opens only the disc that was resting at the front when pressed (keyboard clicks have detail 0).
    if (turns(L.view) && (i !== L.sel || (e.detail > 0 && L.armed !== i))) {
      e.preventDefault();
      pick(i);
      return;
    }
    if (L.view === "list" && innerWidth < 768 && i !== L.sel) {
      e.preventDefault();
      pick(i);
      return;
    }
    open(i, e);
  };

  /* ------------------------------------------------------------ switching views */

  const show = (next: View) => {
    const L = live.current;
    if (next === L.view) return;
    lastView = next;
    live.current.toList = next === "list";
    L.from = L.cur.map((d) => ({ ...d }));
    L.mix = Array(N).fill(0);
    L.swing = Array(N).fill(0);
    L.hub = L.sel;
    L.ride = false;
    L.view = next;
    L.hover = null;
    setHover(null);
    if (next === "list") {
      L.vis = projects.map((_, i) => (i === L.sel && innerWidth < 768 ? 1 : 0));
      const c = L.cur[L.sel];
      L.follow = { x: c.cx, y: c.cy };
    }
    if (turns(next)) {
      // Land with the picked project at the front.
      const base = Math.round(L.rot);
      let diff = mod(L.sel - mod(base, N), N);
      if (diff > N / 2) diff -= N;
      L.rot = L.want = base + diff;
      L.vel = 0;
      L.idle = 0;
      L.loose = L.auto = false;
      L.spin = L.spin.map(() => L.rot);
      L.spinV = L.spinV.map(() => 0);
    }
    setView(next);
    requestAnimationFrame(() => {
      measure();
      const r = reduced();
      L.mix.forEach((_, i) => {
        if (r) L.mix[i] = 1;
        else gsap.to(L.mix, { [i]: 1, duration: FLIGHT_S, delay: Math.abs(away(i, L.hub, N)) * 0.035, ease: "none", overwrite: false });
      });
    });
  };

  /* ------------------------------------------------------------ to the Automation side and back */

  /** The colour's circle, `r` px wide, around the switch (on a phone, around the menu it is in). */
  const pool = (r: number, from = root.current!.querySelector("[data-stay] .switch svg") ?? root.current!.querySelector("header button")!) => {
    const s = from.getBoundingClientRect();
    return `circle(${r}px at ${s.left + s.width / 2}px ${s.top + s.height / 2}px)`;
  };

  /* ------------------------------------------------------------ the loader and the entrances */

  const { contextSafe } = useGSAP(
    () => {
      if (!hydrated) return;
      const q = gsap.utils.selector(root);
      const L = live.current;
      const html = document.documentElement;
      const playLoader = !loaded && html.dataset.intro === "1";
      const words = SplitText.create(q("[data-intro]"), { type: "lines", mask: "lines" });

      if (came && L.cross) {
        setCrossing(null);
        setLoaderGone(true);
        lastView = "orbit";
        q('[data-stay] .switch a[href="/"]')[0]?.focus({ preventScroll: true }); // the link that was pressed went with the old page
        arriving.current = gsap
          .timeline()
          .set(flood.current, { clipPath: pool(Math.hypot(innerWidth, innerHeight)) })
          .to(L.cross, { size: 1, duration: 0.3, ease: "power2.out" }, 0)
          .to(
            L.cross,
            {
              t: 0,
              duration: CROSS_S * L.cross.t,
              ease: "none",
              onComplete: () => {
                L.cross = null;
                drawRing();
              },
            },
            came.far ? 0.1 : 0,
          )
          .to(flood.current, { clipPath: pool(0), duration: 0.95, ease: "power2.inOut" }, 0.25)
          .add(() => setSide(false), 0.66)
          .from(q("[data-fade]"), { autoAlpha: 0, duration: 0.6 }, 1)
          .from(came.far ? q("[data-char], header [data-rise], [data-stay] [data-rise]") : [], { yPercent: 110, duration: 0.8, stagger: 0.02, ease: "expo.out" }, 0)
          .from(q("[data-orbit-text] [data-rise], [data-views] [data-rise]"), { yPercent: 110, duration: 1, stagger: 0.02, ease: "expo.out" }, 1)
          .from(words.lines, { yPercent: 110, duration: 1, stagger: 0.05, ease: "expo.out" }, 0.8);
        return;
      }

      /** The page's own entrance; `t` is where it starts on tl. */
      const entrance = (tl: gsap.core.Timeline, t: number, chars = true) => {
        L.enter = Array(N).fill(1);
        L.ride = L.view === "orbit";
        if (L.view !== "list") {
          const c = innerWidth < 768 ? map(195, 122) : map(740, 450);
          L.from = projects.map(() => ({ cx: c.x, cy: c.y, d: 0, blur: 0, rot: 0, z: 12, o: 1 }));
          L.mix = Array(N).fill(0);
          L.swing = Array(N).fill(0);
          L.hub = L.sel;
          // The picked one sets off first, then whoever has the furthest to go, so none has to overtake.
          L.mix.forEach((_, i) => tl.to(L.mix, { [i]: 1, duration: FLIGHT_S + 0.5, ease: "none" }, t + mod(L.hub - i, N) * 0.07));
        }
        tl.from(q("[data-rise]"), { yPercent: 110, duration: 1.1, stagger: 0.035, ease: "expo.out" }, t + 0.35)
          .from(words.lines, { yPercent: 110, duration: 1.1, stagger: 0.06, ease: "expo.out" }, t + 0.45)
          .from(q("[data-focus] > *"), { autoAlpha: 0, duration: 0.9, stagger: 0.12 }, t + 0.9)
          .from(q("[data-fade]"), { autoAlpha: 0, duration: 0.8 }, t + 0.8)
          .from(q("[data-orbit-text] [data-roll]"), { yPercent: 110, duration: 1, stagger: 0.04, ease: "expo.out" }, t + 0.9);
        if (chars) tl.from(q("[data-wordmark] [data-char]"), { yPercent: 105, duration: 1.3, stagger: 0.06, ease: "expo.out" }, t);
      };

      if (reduced()) {
        loaded = true;
        delete html.dataset.intro;
        setLoaderGone(true);
        return;
      }

      if (!playLoader) {
        setLoaderGone(true);
        const tl = gsap.timeline({ paused: true });
        entrance(tl, 0);
        const cancel = onReveal(() => tl.play());
        return () => cancel();
      }

      // ---- The loader: the ring draws as the page loads, the logo's rings come in one by one, the count rolls.
      setIntro(true);
      html.style.overflow = "hidden";
      html.dataset.loading = "";
      // The discs sit in their places behind the loader, too faint to see (globals.css), so the graphics card has drawn each once
      // before the ride. Just short of 1: the auto turn waits.
      L.enter = Array(N).fill(0.999);
      const masks = [...root.current!.querySelectorAll<SVGCircleElement>("[data-ring-mask]")];
      const prog = hz.current.prog!;
      prog.style.strokeDasharray = "0 1";
      prog.setAttribute("opacity", "1");
      masks.forEach((m) => (m.style.strokeDasharray = "0 1"));
      gsap.set(hz.current.back, { opacity: 0.12 });
      gsap.set(hz.current.front, { opacity: 0 });
      gsap.from(q("[data-load] [data-rise-l]"), { yPercent: 110, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.1 });

      const t0 = performance.now();
      let ready = false;
      // The discs' pictures are fetched and unpacked while the count runs, so none holds up the ride round the ring.
      const pictures = [...root.current!.querySelectorAll<HTMLImageElement>("a.disc img")].map((img) => {
        img.loading = "eager";
        return img.decode().catch(() => {});
      });
      Promise.all([...pictures, document.fonts?.ready, new Promise((r) => (document.readyState === "complete" ? r(0) : addEventListener("load", r, { once: true })))]).then(() => (ready = true));
      let shown = 0;
      let finished = false;
      let lastT = performance.now();
      const tick = () => {
        const now = performance.now();
        const dt = Math.min(0.1, (now - lastT) / 1000);
        lastT = now;
        const el = (now - t0) / 1000;
        // Never ahead of the page, never under 1.6 s so the ring is seen drawing, never stuck past 8 s.
        const goal = (ready || el > 5) && el > 1.2 ? 1 : Math.min(0.9, el / 1.8);
        shown = Math.min(1, goal, shown + (goal - shown) * (1 - Math.pow(0.03, dt)) + dt * 0.25);
        prog.style.strokeDasharray = `${shown} 1`;
        masks.forEach((m, k) => (m.style.strokeDasharray = `${gsap.utils.clamp(0, 1, shown * 3 - k)} 1`));
        setPct(Math.floor(shown * 100));
        if (shown >= 1 && !finished) {
          finished = true;
          gsap.ticker.remove(tick);
          leave();
        }
      };
      gsap.ticker.add(tick);

      // ---- The hand-off: the count rolls away, the small wordmark grows into the big one, the discs ride in.
      const leave = () => {
        const small = q("[data-small-mark]")[0] as HTMLElement;
        const big = q("[data-wordmark]")[0] as HTMLElement;
        const tl = gsap.timeline({
          onComplete: () => {
            loaded = true;
            html.style.overflow = "";
            delete html.dataset.intro;
            delete html.dataset.loading;
            setIntro(false);
            setLoaderGone(true);
          },
        });
        tl.to(q("[data-load] [data-rise-l]"), { yPercent: -110, duration: 0.6, stagger: 0.05, ease: "expo.in" }, 0.1)
          .to(hz.current.back, { opacity: 1, duration: 1, ease: "power2.inOut" }, 0.2)
          .to(hz.current.front, { opacity: 1, duration: 1, ease: "power2.inOut" }, 0.2)
          .to(prog, { opacity: 0, duration: 0.6 }, 0.6);
        entrance(tl, 0.55, false);
        // The big wordmark starts exactly over the small one, so nothing shows at full size before it grows.
        const a = small.getBoundingClientRect();
        const b = big.getBoundingClientRect();
        gsap.set(big, { x: a.left - b.left, y: a.top - b.top, scale: a.height / b.height, transformOrigin: "0 0" });
        small.style.visibility = "hidden";
        tl.to(big, { x: 0, y: 0, scale: 1, duration: 1.5, ease: "expo.inOut" }, 0.3);
        // The hidden parts show now, already in their "from" places; the loader stays up for its own exit.
        discs.current.forEach((d) => d && (d.style.opacity = "0")); // until the ride's first frame, so none shows in place
        html.dataset.intro = "out";
      };
      return () => {
        gsap.ticker.remove(tick);
        html.style.overflow = "";
        delete html.dataset.loading;
      };
    },
    { scope: root, dependencies: [hydrated, phone] },
  );

  /** To Automation: the colour floods in from the switch, and the discs leave the ring for the lines of that page's list. */
  const cross = contextSafe((from: Element) => {
    const L = live.current;
    if (leaving.current) return true;
    if (reduced()) return false;
    leaving.current = true;
    arriving.current?.kill(); // pressed while still coming back: turn around from here
    const { color, ink, dim } = workflows[0];
    const q = gsap.utils.selector(root);
    root.current!.style.pointerEvents = "none";
    const back = L.cross;
    const X = (L.cross ??= { t: 0, rank: ranks(L.cur), size: 1 });
    setSide(true);
    gsap
      .timeline({
        delay: from.closest("#menu-sheet") ? 0.4 : 0, // the menu is still closing
      })
      .to(q("[data-orbit-text] :is([data-rise], [data-roll]), [data-views] [data-rise]"), { yPercent: -110, duration: 0.4, stagger: 0.006, ease: "power3.in", overwrite: true }, 0)
      .to(q("[data-orbit-text], [data-views], [data-list], [data-grid], [data-intro]"), { autoAlpha: 0, duration: 0.25, ease: "none" }, 0.2)
      .fromTo(flood.current, { clipPath: back ? getComputedStyle(flood.current!).clipPath : pool(0, from) }, { clipPath: pool(Math.hypot(innerWidth, innerHeight), from), duration: 0.95, ease: "power2.inOut" }, 0)
      .to(X, { t: 1, size: 1, duration: CROSS_S * (1 - X.t), ease: "none" }, 0)
      .add(() => {
        setCrossing({ to: "automation", color, ink, dim, at: X });
        router.push("/automation", { scroll: false });
      }, DOWN * CROSS_S);
    return true;
  });

  // A new pick in Orbit: the labels on the ring roll over; in List the row under the pointer.
  useEffect(() => {
    if (braces.current && view === "grid" && !reduced()) gsap.fromTo(braces.current.children, { scaleY: 0.7 }, { scaleY: 1, duration: 0.9, ease: "elastic.out(1, 0.45)", transformOrigin: "50% 50%" });
  }, [hover, sel, view]);

  // The views' own parts rise in each time their view opens.
  useGSAP(
    () => {
      if (reduced() || intro) return;
      const q = gsap.utils.selector(root);
      if (view === "list") {
        gsap.from(q("[data-list] [data-line]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.2, stagger: 0.04, ease: "expo.inOut" });
        gsap.from(q("[data-list] [data-col]"), { scaleY: 0, transformOrigin: "50% 0", duration: 1.4, stagger: 0.08, ease: "expo.inOut" });
        gsap.from(q("[data-list] [data-cell-text]"), { yPercent: 110, duration: 1, stagger: 0.025, ease: "expo.out", delay: 0.2 });
      }
      if (view === "grid") gsap.from(q("[data-grid-text]"), { yPercent: 110, duration: 1, stagger: 0.06, ease: "expo.out", delay: 0.4 });
      if (turns(view)) {
        // fromTo: a second switch while they rise must not take the half-way place for the end.
        gsap.fromTo(q("[data-orbit-text] [data-roll]"), { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.04, ease: "expo.out", delay: live.current.cross ? 1 : 0.5, overwrite: true });
      }
    },
    { scope: root, dependencies: [view], revertOnUpdate: false },
  );

  const p = projects[sel];
  const lit = hover ?? sel;
  const hoverIn = (i: number) => {
    live.current.toList = false;
    live.current.hover = i;
    setHover(i);
    if (live.current.view === "list") {
      live.current.sel = i;
      setSel(i);
    }
  };
  const hoverOut = () => {
    live.current.hover = null;
    setHover(null);
  };

  const ring = turns(view);
  const label = LABELS[ring ? view : "orbit"];
  /** The picked disc's size, which the focus rings close around. */
  const size = ring && view !== "orbit" ? front(view, phone).d : phone ? 134 : 230;
  const round = (gap: number): CSSProperties => {
    const w = phone ? `calc(var(--pm, 1px) * ${size + gap})` : v(size + gap);
    return { width: w, height: w, translate: "-50% -50%" };
  };
  const rowOn = phone ? sel : hover;

  return (
    <div ref={root} style={side ? ({ "--grey": (came ?? workflows[0]).dim, color: (came ?? workflows[0]).ink } as CSSProperties) : undefined} className="relative h-svh overflow-clip bg-white select-none [&[data-dragging]]:cursor-grabbing [&[data-dragging]_*]:pointer-events-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <div data-hide>
        <Nav current="work" giant cross={cross} />
      </div>

      {/* The Automation side's colour, which comes out of the switch and goes back into it. */}
      <div ref={flood} aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 1, background: (came ?? workflows[0]).color, clipPath: came ? undefined : "circle(0px)" }} />

      {/* The wordmark, set huge and cropped by the top edge. */}
      <h1 data-wordmark data-hide className="absolute origin-top-left font-bold leading-none tracking-[-0.055em]" style={phone ? { left: 12, top: -4, fontSize: 76, zIndex: 41, scale: ring || side ? "1" : "0.29", translate: ring || side ? "0 0" : "4px 22px", transformOrigin: "0 0", transition: "scale 0.9s cubic-bezier(0.16,1,0.3,1), translate 0.9s cubic-bezier(0.16,1,0.3,1)" } : { left: v(14), top: v(-18), fontSize: v(168), zIndex: 41 }}>
        <span aria-hidden className="flex">
          {"marn".split("").map((c, i) => (
            <span key={i} className="mask" style={{ overflowClipMargin: "0.3em" }}>
              <span data-char>{c}</span>
            </span>
          ))}
        </span>
        <span className="sr-only">marn, Marione Ralph Galman: designer and developer</span>
      </h1>

      {/* The ring: its back under the logo, its front half over it; the loader draws the progress stroke. */}
      <svg ref={(el) => void (hz.current.svg = el)} data-track aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ zIndex: 5, opacity: ring || side ? 1 : 0, transition: "opacity 0.6s" }}>
        <path ref={(el) => void (hz.current.back = el)} fill="none" stroke="currentColor" strokeWidth={1} pathLength={1} vectorEffect="non-scaling-stroke" />
        <path ref={(el) => void (hz.current.prog = el)} fill="none" stroke="#000" strokeWidth={1.5} pathLength={1} strokeDasharray="0 1" opacity={0} vectorEffect="non-scaling-stroke" />
      </svg>
      <svg data-track aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ zIndex: view === "gyroscope" ? 35 : 21, opacity: ring || side ? 1 : 0, transition: "opacity 0.6s" }} viewBox={undefined}>
        <path ref={(el) => void (hz.current.front = el)} fill="none" stroke="currentColor" strokeWidth={1} pathLength={1} vectorEffect="non-scaling-stroke" />
      </svg>

      {/* The far end of the spiral: plain dots, moved by transform alone, that carry it on down to nothing. */}
      <div ref={dots} aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 7, opacity: view === "spiral" ? 1 : 0, transition: `opacity 0.4s ${view === "spiral" ? "1s" : "0s"}` }}>
        {Array.from({ length: DEEP }, (_, j) => (
          <span key={j} className="absolute left-0 top-0 size-10 origin-top-left rounded-full" style={{ background: "radial-gradient(closest-side, currentColor 72%, transparent)", willChange: "transform" }} />
        ))}
      </div>

      {/* The ink the discs trail between views. */}
      <canvas ref={ink} aria-hidden className="pointer-events-none absolute inset-0 size-full" style={{ zIndex: 8 }} />

      {/* Eclipse: the shadow on each disc, and the light that shows around the one in front when it is covered. */}
      <svg ref={shades} aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ zIndex: 36 }}>
        {projects.map((pr) => (
          <path key={pr.slug} />
        ))}
        <circle fill="none" strokeWidth={5} opacity={0} />
      </svg>

      {/* The type logo at the centre of the ring. */}
      <div
        ref={logo}
        aria-hidden
        className="absolute"
        style={{
          zIndex: 20,
          left: 0,
          top: 0,
          width: phone ? "calc(var(--pm, 1px) * 124)" : v(238),
          translate: "-50% -50%",
          opacity: view === "orbit" && !side ? 1 : 0, // the discs cross where it stands
          scale: view === "orbit" ? "1" : "0.6",
          transition: `opacity ${side ? 0.25 : 0.7}s, scale 1s cubic-bezier(0.16,1,0.3,1)`,
        }}
      >
        <TypeRings time={time} className="block w-full" />
      </div>

      {/* The focus rings that mark the front of the ring. */}
      <div ref={focus} data-hide aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ zIndex: 29, opacity: ring ? 1 : 0, transition: "opacity 0.5s" }}>
        <div data-focus className="relative">
          <div className="absolute rounded-full border-[1.5px] border-black" style={round(phone ? 18 : 32)} />
          <svg className="spin-slow absolute" style={round(phone ? 34 : 60)}>
            <circle cx="50%" cy="50%" r="49.8%" fill="none" stroke="#000" strokeDasharray="2 7" />
          </svg>
          <div ref={dot} className={`absolute ${view === "orbit" ? "spin" : ""}`} style={{ ...round(phone ? 18 : 32) }}>
            <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
          </div>
        </div>
      </div>

      {/* The discs. Each is the link to its case study. */}
      <div data-hide>
        {projects.map((pr, i) => (
          <a
            key={pr.slug}
            ref={(el) => void (discs.current[i] = el)}
            href={`/work/${pr.slug}`}
            aria-label={`${pr.title}, ${pr.kind}`}
            data-cursor={ring && i !== sel ? "turn" : "open"}
            data-grey="1"
            className={`disc overflow-hidden ${ring ? "cursor-grab touch-none" : ""}`}
            style={{ width: BASE, height: BASE, opacity: 0, pointerEvents: view === "list" && !phone ? "none" : undefined }}
            onClick={(e) => onDisc(i, e)}
            onFocus={() => (ring ? pick(i) : hoverIn(i))}
            onPointerEnter={(e) => e.pointerType === "mouse" && hoverIn(i)}
            onPointerLeave={hoverOut}
            draggable={false}
          >
            <ProjectCircle slug={pr.slug} className="size-full" paused={(ring && i !== sel && i !== hover) || (view === "grid" && i !== (hover ?? sel))} />
          </a>
        ))}
      </div>

      {/* ---------------- The orbits (desktop): the intro, the list on the left, the labels by the front disc. */}
      {ring && !phone && (
        <div data-orbit-text className="t-small">
          <div data-hide className="absolute" style={{ left: `calc(50% + ${v(40)})`, top: v(58), width: v(310), zIndex: 42 }}>
            <p data-intro className="leading-[1.3]">
              {INTRO}
            </p>
            <a href={`mailto:${contactEmail}`} className="u-draw mt-[0.9em] inline-block font-bold">
              <span className="mask">
                <span data-rise>{contactEmail}</span>
              </span>
            </a>
          </div>
          {/* Centred on the left edge; in Eclipse the discs cross there, so the names sit under their line. */}
          <ul data-hide className="absolute leading-[1.55] transition-[top] duration-1000 ease-arrive motion-reduce:transition-none" style={{ left: v(20), top: view === "eclipse" ? `min(calc(50% + ${v(560 - 450)}), calc(100% - ${N * 1.55}em - 64px))` : `calc(50% - ${(N * 1.55) / 2}em)`, zIndex: 42 }} onPointerLeave={hoverOut}>
            {projects.map((pr, i) => (
              <li key={pr.slug}>
                <a
                  href={`/work/${pr.slug}`}
                  className={`block transition-colors duration-300 ${i === sel ? "font-bold" : "t-grey hover:text-black"}`}
                  onClick={(e) => (plainClick(e) ? (i === live.current.sel ? open(i, e) : (e.preventDefault(), pick(i))) : undefined)}
                >
                  <span className="mask">
                    <span data-rise>{pr.title}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {/* The front disc's name and kind: either side of it on the ring, under it, or beside it on the spiral. */}
          <p data-hide className="pointer-events-none absolute font-bold" style={{ right: `calc(50% - ${v(label.name - 720)})`, top: `calc(50% + ${v(label.y - 450)})`, zIndex: 42 }}>
            <span className="mask">
              <span key={p.slug} className={hover !== null && hover !== sel ? "t-grey" : ""} data-roll>
                <span className="roll-in">{p.title}</span>
              </span>
            </span>
          </p>
          <p data-hide className="pointer-events-none absolute" style={view === "spiral" ? { right: `calc(50% - ${v(label.kind - 720)})`, top: `calc(50% + ${v(label.y - 450)} + 1.3em)`, zIndex: 42 } : { left: `calc(50% + ${v(label.kind - 720)})`, top: `calc(50% + ${v(label.y - 450)})`, zIndex: 42 }}>
            <span className="mask">
              <span key={p.slug} className={hover !== null && hover !== sel ? "t-grey" : ""} data-roll>
                <span className="roll-in">{p.kind}</span>
              </span>
            </span>
          </p>
        </div>
      )}

      {/* ---------------- Orbit (phone): the intro above, the picked project and its button below. */}
      {phone && (
        <div className="absolute inset-x-0 flex flex-col" style={{ top: 96, bottom: 64, padding: "0 16px", zIndex: 42, pointerEvents: "none" }}>
          <p data-intro data-hide className="leading-[1.35]" style={{ fontSize: 14, opacity: ring ? 1 : 0, transition: "opacity 0.4s" }}>
            {INTRO_PHONE}
          </p>
          {ring && (
            <>
              {/* Sized in the ring's own unit, so the front disc never reaches the name below at any width. */}
              <div data-orbit-box className="relative mx-[-16px] flex-none" style={{ height: "min(calc(var(--m) * 305), max(220px, calc(100svh - 500px)))" }} />
              <div data-orbit-text data-hide className="pointer-events-auto text-center">
                <p className="mask font-bold tracking-[-0.03em]" style={{ fontSize: 28 }}>
                  <span data-roll key={p.slug}>
                    <span className="roll-in">{p.title}</span>
                  </span>
                </p>
                <p className="mask t-grey" style={{ fontSize: 14 }}>
                  <span data-roll key={`k${p.slug}`}>
                    <span className="roll-in">{p.kind}</span>
                  </span>
                </p>
                <p className="mask mt-3" style={{ fontSize: 14 }}>
                  <span data-roll key={`n${p.slug}`}>
                    <span className="roll-in">
                      {p.number} {p.numberCaption}
                    </span>
                  </span>
                </p>
                <a data-fade href={`/work/${p.slug}`} onClick={(e) => open(sel, e)} className="pill pill-solid mt-5 w-full" style={{ fontSize: 15 }}>
                  Open
                </a>
                <p data-fade className="t-grey mt-4" style={{ fontSize: 14 }}>
                  Drag a project to the front
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------------- Grid: the cells the discs fly into; the braces close on the one under the pointer. */}
      {view === "grid" && (
        <>
          <div
            className="absolute grid"
            style={
              phone
                ? { left: 16, right: 16, top: 96, bottom: 120, gridTemplateColumns: "1fr 1fr", gridAutoRows: "minmax(0, 1fr)", gap: 18 }
                : { left: `calc(50% - ${v(480)})`, width: v(1120), top: `calc(50% - ${v(260)})`, height: v(640), gridTemplateColumns: "repeat(5, 1fr)", columnGap: v(60), rowGap: v(60) }
            }
          >
            {projects.map((pr) => (
              <div key={pr.slug} data-cell className="aspect-square self-center justify-self-center" style={{ width: phone ? "72%" : "100%", maxHeight: "100%" }} />
            ))}
          </div>
          <div ref={braces} data-grid aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 31 }}>
            <Brace side="l" className="absolute left-0 top-0" />
            <Brace side="r" className="absolute left-0 top-0" />
          </div>
          <div data-grid className="t-small absolute" style={phone ? { left: 16, bottom: 72, zIndex: 42, fontSize: 14 } : { left: v(20), top: "50%", translate: "0 -50%", zIndex: 42 }}>
            <p className="mask font-bold">
              <span data-grid-text key={lit}>
                <span className="roll-in">{projects[lit].title}</span>
              </span>
            </p>
            <p className="mask">
              <span data-grid-text key={`k${lit}`}>
                <span className="roll-in">{projects[lit].kind}</span>
              </span>
            </p>
          </div>
          {!phone && (
            <p data-grid className="t-small t-grey mask absolute left-1/2 -translate-x-1/2" style={{ bottom: v(20), zIndex: 42 }}>
              <span data-grid-text>Click a project to open</span>
            </p>
          )}
        </>
      )}

      {/* ---------------- List: a table of the projects; the picked disc trails the pointer. */}
      {view === "list" && (
        <div data-list className="absolute inset-0" style={{ zIndex: 25 }} onPointerLeave={() => (live.current.pointer = null)}>
          {!phone &&
            [416, 688, 1228].map((x) => (
              <div key={x} data-col aria-hidden className="absolute w-px" style={{ left: v(x), top: `calc(50% + ${v(200 - 450)})`, bottom: v(56), background: "var(--hair)" }} />
            ))}
          {!phone && (
            <div className="t-grey absolute" style={{ top: `calc(50% + ${v(212 - 450)})`, left: 0, right: 0, fontSize: "max(11px, calc(var(--v) * 11))" }}>
              {[
                ["Project", 20],
                ["Type", 428],
                ["Hypothesis", 700],
              ].map(([t, x]) => (
                <span key={t} className="mask absolute" style={{ left: v(x as number) }}>
                  <span data-cell-text>{t}</span>
                </span>
              ))}
            </div>
          )}
          <ul className="absolute inset-x-0" style={phone ? { top: 92 } : { top: `calc(50% + ${v(250 - 450)})` }} onPointerLeave={hoverOut}>
            {projects.map((pr, i) => (
              <li key={pr.slug} data-row className="relative" style={{ height: phone ? PHONE_ROW : ROW }}>
                <div data-line aria-hidden className="absolute top-0 h-px" style={{ left: phone ? 16 : 0, right: phone ? 16 : 0, background: "var(--hair)" }} />
                <a
                  href={`/work/${pr.slug}`}
                  className={`absolute inset-0 flex transition-colors duration-300 ${i === rowOn ? "text-black" : "t-grey"}`}
                  style={phone ? { flexDirection: "column", justifyContent: "center", padding: "0 16px" } : { alignItems: "center" }}
                  onPointerEnter={(e) => e.pointerType === "mouse" && hoverIn(i)}
                  onFocus={() => hoverIn(i)}
                  onClick={(e) => onDisc(i, e)}
                >
                  <span className={`mask leading-tight ${i === rowOn ? "font-bold" : ""}`} style={phone ? { fontSize: `min(24px, calc(${PHONE_ROW} * 0.36))`, letterSpacing: "-0.02em" } : { position: "absolute", left: v(20), fontSize: v(22) }}>
                    <span data-cell-text>{pr.title}</span>
                  </span>
                  <span className={`mask ${phone ? "" : "t-small"}`} style={phone ? { fontSize: 13, color: i === sel ? "#000" : undefined } : { position: "absolute", left: v(428), fontSize: "max(13px, calc(var(--v) * 15))" }}>
                    <span data-cell-text>{pr.kind}</span>
                  </span>
                  {!phone && (
                    <span className="mask" style={{ position: "absolute", left: v(700), width: v(516), lineHeight: 1.25, fontSize: "max(13px, calc(var(--v) * 15))" }}>
                      <span data-cell-text>{pr.hypothesis}</span>
                    </span>
                  )}
                  {!phone && i === rowOn && (
                    <span className="mask font-bold text-black" style={{ position: "absolute", left: v(1240), fontSize: "max(13px, calc(var(--v) * 15))" }}>
                      <span className="roll-in">Open</span>
                    </span>
                  )}
                </a>
              </li>
            ))}
            <li aria-hidden className="relative h-px">
              <div data-line className="absolute top-0 h-px" style={{ left: phone ? 16 : 0, right: phone ? 16 : 0, background: "var(--hair)" }} />
            </li>
          </ul>
          {phone && (
            <p className="absolute" style={{ left: 16, top: `calc(116px + ${N} * ${PHONE_ROW})`, fontSize: 13 }}>
              Tap again to open
            </p>
          )}
        </div>
      )}

      {/* ---------------- The view switch, set to the width of the wordmark above it (along the bottom on a phone), and the small print. */}
      <div data-hide data-views className="absolute flex justify-between leading-[1.25]" style={phone ? { left: 16, right: 16, bottom: 22, zIndex: 44, fontSize: 14 } : { left: v(20), top: v(138), width: v(386), minWidth: "max-content", gap: "0.5em", zIndex: 44, fontSize: "max(12px, calc(var(--v) * 16))" }} role="group" aria-label="View">
        {VIEWS.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={view === w}
            onClick={() => show(w)}
            data-cursor={w}
            className={`u-draw capitalize transition-colors duration-300 ${view === w ? "font-bold" : "t-grey hover:text-black"}`}
            style={{ padding: phone ? "10px 0" : "4px 0" }}
          >
            <span className="mask">
              <span data-rise>{w}</span>
            </span>
          </button>
        ))}
      </div>
      {!phone && (
        <div data-hide data-stay className="t-small absolute" style={{ left: v(20), bottom: v(24), zIndex: 44 }}>
          <Switch on={side} cross={cross} />
        </div>
      )}
      {!phone && (
        <p data-hide className="t-small absolute" style={{ right: v(20), bottom: v(24), zIndex: 44 }}>
          <span className="mask">
            <span data-rise>© 2026 marn</span>
          </span>
        </p>
      )}

      {/* ---------------- The loader's own parts: the small wordmark, the line, the count. */}
      {!loaderGone && (
        <div data-load aria-hidden className="loader pointer-events-none absolute inset-0" style={{ zIndex: 50 }}>
          <span data-small-mark className="absolute font-bold leading-none tracking-[-0.055em]" style={phone ? { left: 16, top: 18, fontSize: 22 } : { left: v(20), top: v(18), fontSize: "max(20px, calc(var(--v) * 24))" }}>
            marn
          </span>
          <p className="mask absolute font-bold tracking-[-0.04em]" style={{ right: phone ? 12 : v(16), bottom: phone ? 12 : v(10), fontSize: phone ? 72 : v(120) }}>
            <span data-rise-l>
              <Count n={pct} />
            </span>
          </p>
        </div>
      )}
      <span className="sr-only" role="status">
        {intro ? `Loading, ${pct}%` : ""}
      </span>
    </div>
  );
}

const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
