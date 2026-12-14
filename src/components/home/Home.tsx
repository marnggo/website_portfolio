"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { ProjectCircle } from "@/components/ProjectCircle";
import { Nav } from "@/components/site/Nav";
import { onReveal, transition } from "@/components/site/Transition";
import { TypeRings } from "@/components/site/TypeRings";
import { contactEmail, projects } from "@/data/projects";
import { useHydrated, usePhone } from "@/lib/phone";
import { mPx, reduced, useManilaTime, v, vPx } from "@/lib/site";

gsap.registerPlugin(useGSAP, SplitText);

type View = "orbit" | "grid" | "list";
type Pt = { x: number; y: number };
type Disc = { cx: number; cy: number; d: number; blur: number; rot: number; z: number };

const N = projects.length;
const BASE = 400; // every disc is a 400px box moved and scaled by transform only
const deg = Math.PI / 180;

// The orbit, measured from frame 01 (1440 x 900): P(θ) = C + A cos θ + B sin θ, front at θ = 90°.
// Size and blur follow depth (sin θ) through the frame's four sizes: back 60, far 103, near 188, front 230.
const DESK = { C: { x: 740, y: 470 }, A: { x: 507.5, y: -184.2 }, B: { x: 51, y: 141 }, size: [60, 103, 188, 230], blur: [12, 8.3, 2, 0], logo: 238 };
// Phone (frame 10): a flatter ring across the full width, its centre in the orbit box.
const PHONE = { C: { x: 195, y: 162 }, A: { x: 176, y: -10 }, B: { x: 8, y: 66 }, size: [30, 48, 84, 134], blur: [7, 5, 1.5, 0], logo: 150 };
const DEPTH = [-1, -0.5, 0.5, 1];
const along = (t: number[], s: number) => {
  for (let i = 1; i < 4; i++) if (s <= DEPTH[i]) return t[i - 1] + ((t[i] - t[i - 1]) * (s - DEPTH[i - 1])) / (DEPTH[i] - DEPTH[i - 1]);
  return t[3];
};
const mod = (a: number, n: number) => ((a % n) + n) % n;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeX = gsap.parseEase("power3.inOut");
const easeY = gsap.parseEase("expo.inOut");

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
 * The home page, frames 00-05 and 10-11. One set of six live discs plays every part: the loader draws the ring
 * the discs then ride in on; Orbit turns them around the type logo (wheel, swipe, or the list on the left);
 * Grid and List send the same discs flying to their new places; a click flies the disc into its case study.
 */
export function Home() {
  const root = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const hydrated = useHydrated();
  const time = useManilaTime();
  const [view, setView] = useState<View>(lastView);
  const [sel, setSel] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [pct, setPct] = useState(0);
  const [intro, setIntro] = useState(false); // the loader is playing
  const [loaderGone, setLoaderGone] = useState(false); // its DOM is only needed on the first landing

  // Everything the frame loop reads; refs so the loop never restarts.
  const live = useRef({
    view: lastView as View,
    rot: 0, // the ring's turn, in projects: disc i sits at 90° + (i - rot) * 60°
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
    // Each disc chases the ring on a spring of its own, so a turn ripples through the six and overshoots a little.
    spin: Array(N).fill(0) as number[],
    pressed: null as number | null, // the disc under a held button
    armed: null as number | null, // the disc that was already settled at the front when the press began
    auto: null as gsap.core.Tween | null, // the auto turn's tween; any steering kills it
    squeeze: Array(N).fill(1) as number[], // 1 at rest, dips while pressed; scales about the disc's centre
    spinV: Array(N).fill(0) as number[],
    drag: null as { i: number; x: number; y: number; x0: number; y0: number; moved: boolean; id: number; vel: number; t: number; done: boolean } | null,
    idle: 0,
    progress: 0,
  });
  const discs = useRef<(HTMLAnchorElement | null)[]>([]);
  const hz = useRef<{ back: SVGPathElement | null; front: SVGPathElement | null; prog: SVGPathElement | null; svg: SVGSVGElement | null }>({ back: null, front: null, prog: null, svg: null });
  const focus = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const braces = useRef<HTMLDivElement>(null);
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
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, d: Math.min(r.width, r.height), blur: 0, rot: 0, z: 30 };
    }
    if (L.view === "list") {
      const d = (innerWidth < 768 ? 176 : 215) * k * L.vis[i];
      // Desktop: on the switch into list the discs fold into the bottom-right of the List switch; hovering is as before.
      const m = innerWidth < 768 || !L.toList ? null : L.listMark;
      const home = m ? { x: m.right, y: m.bottom - 4 } : L.follow;
      const v = L.vis[i];
      return { cx: lerp(home.x, L.follow.x, v), cy: lerp(home.y, L.follow.y, v), d, blur: 0, rot: (1 - L.vis[i]) * -90, z: 30 + Math.round(L.vis[i] * 10) };
    }
    const e = L.enter[i];
    const a = 90 + (i - L.spin[i]) * 60 - (1 - e) * 300;
    const { p, s } = orbitAt(a);
    const g = geo();
    // A slow bob and breath that fades to nothing at the front, so the picked disc rests dead centre.
    const free = reduced() ? 0 : Math.min(1, (1 - s) * 1.5);
    const bob = Math.sin(now * 1.3 + i * 1.9) * 5 * k * free;
    const sway = Math.cos(now * 0.9 + i * 2.7) * 3 * k * free;
    const d = along(g.size, s) * k * Math.min(1, e * 2.5) * (1 + 0.025 * free * Math.sin(now * 1.7 + i));
    return { cx: p.x + sway, cy: p.y + bob, d, blur: along(g.blur, s), rot: 0, z: s < 0 ? 10 + Math.round((s + 1) * 4) : 30 + Math.round(s * 9) };
  };

  /** The ring's paths in viewport px: the full ellipse, its front half (drawn over the logo) and the loader's progress. */
  const drawRing = () => {
    const { back, front, prog, svg } = hz.current;
    if (!back || !front || !prog || !svg) return;
    svg.setAttribute("viewBox", `0 0 ${svg.clientWidth} ${svg.clientHeight}`);
    const pts = (a0: number, a1: number) => {
      let d = "";
      for (let k = 0; k <= 160; k++) {
        const { p } = orbitAt(a0 + ((a1 - a0) * k) / 160);
        d += `${k ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
      return d;
    };
    back.setAttribute("d", pts(0, 360) + "Z");
    front.setAttribute("d", pts(0, 180));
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

  useEffect(() => {
    const L = live.current;
    measure();
    const now0 = performance.now();
    L.cur = projects.map((_, i) => target(i, 0));
    L.from = L.cur.map((d) => ({ ...d }));
    let last = performance.now();

    const frame = () => {
      const tNow = performance.now();
      const dt = Math.min(0.05, (tNow - last) / 1000);
      last = tNow;
      const now = (tNow - now0) / 1000;
      const r = reduced();

      // List: the picked disc trails the pointer (desktop) or sits beside the picked row (phone).
      if (L.view === "list") {
        const k = unit();
        let goal: Pt;
        if (innerWidth < 768) {
          const row = L.rows[L.sel];
          goal = row ? { x: row.left + 274 * k, y: row.top + row.height / 2 } : L.follow;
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
      if (L.view === "orbit" && !r) {
        L.idle += dt;
        if (L.idle > 5.5 && L.hover === null && !L.drag && L.enter[N - 1] === 1 && !document.hidden) {
          L.idle = 0;
          turnTo(Math.round(L.rot) + 1);
          L.auto = turn.current;
        }
      }

      // Springs: underdamped and each a touch different, so the ring settles with a jiggle, not on rails.
      for (let i = 0; i < N; i++) {
        if (r) {
          L.spin[i] = L.rot;
          L.spinV[i] = 0;
          continue;
        }
        const kS = 170 + ((i * 37) % 70);
        const c = 2 * Math.sqrt(kS) * 0.42;
        for (let n = 0, h = dt / 3; n < 3; n++) {
          L.spinV[i] += ((L.rot - L.spin[i]) * kS - L.spinV[i] * c) * h;
          L.spin[i] += L.spinV[i] * h;
        }
      }

      for (let i = 0; i < N; i++) {
        const el = discs.current[i];
        if (!el) continue;
        const t = target(i, now);
        const m = L.mix[i];
        const c =
          m >= 1
            ? t
            : {
                cx: lerp(L.from[i].cx, t.cx, easeX(m)),
                cy: lerp(L.from[i].cy, t.cy, easeY(m)),
                d: lerp(L.from[i].d, t.d, easeY(m)),
                blur: lerp(L.from[i].blur, t.blur, m),
                rot: lerp(L.from[i].rot, t.rot, m),
                z: m > 0.5 ? t.z : L.from[i].z,
              };
        L.cur[i] = c;
        L.squeeze[i] = r ? 1 : lerp(L.squeeze[i], L.pressed === i ? 0.95 : 1, 1 - Math.pow(0.0001, dt));
        const sd = c.d * L.squeeze[i];
        el.style.transform = `translate3d(${c.cx - sd / 2}px, ${c.cy - sd / 2}px, 0) scale(${Math.max(0.0001, sd / BASE)}) rotate(${c.rot}deg)`;
        el.style.setProperty("--blur", `${c.blur.toFixed(1)}px`);
        el.style.zIndex = String(c.z);
        el.style.opacity = c.d < 1 ? "0" : "1";
        const lit = L.hover ?? L.sel;
        // Orbit: the front disc and the one under the pointer both show their colour; elsewhere the lit one.
        el.dataset.grey = L.view === "list" || i === lit || (L.view === "orbit" && (i === L.sel || i === L.hover)) ? "0" : "1";
      }

      if (logo.current) {
        const c = innerWidth < 768 ? map(195, 122) : map(740, 450);
        logo.current.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
      }
      // The orbit's front spot: its focus rings, and the label under a hovered disc.
      if (focus.current) {
        const f = orbitAt(90).p;
        focus.current.style.transform = `translate3d(${f.x}px, ${f.y}px, 0)`;
      }
      if (tag.current && L.hover !== null && L.view === "orbit") {
        const c = L.cur[L.hover];
        tag.current.style.transform = `translate3d(${c.cx}px, ${c.cy + c.d / 2 + 14}px, 0)`;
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
      if (L.view === "orbit" && s !== L.sel) {
        L.sel = s;
        setSel(s);
      }
    };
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

  const turn = useRef<gsap.core.Tween | null>(null);
  function turnTo(goal: number) {
    const L = live.current;
    turn.current?.kill();
    if (reduced()) return void (L.rot = goal);
    turn.current = gsap.to(L, { rot: goal, duration: 0.7, ease: "power3.out" });
  }
  /** Bring project i to the front by the short way round. */
  const pick = (i: number) => {
    const L = live.current;
    L.idle = 0;
    if (L.view !== "orbit") {
      L.sel = i;
      setSel(i);
      return;
    }
    const base = Math.round(L.rot);
    let diff = mod(i - mod(base, N), N);
    if (diff > N / 2) diff -= N;
    turnTo(base + diff);
  };

  // Wheel and trackpad turn the ring (the home page does not scroll), settling on the nearest project.
  useEffect(() => {
    const el = root.current!;
    let settle: ReturnType<typeof setTimeout>;
    const wheel = (e: WheelEvent) => {
      const L = live.current;
      if (L.view !== "orbit" || reduced()) return;
      e.preventDefault();
      turn.current?.kill();
      L.idle = 0;
      L.rot += (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 0.004;
      clearTimeout(settle);
      settle = setTimeout(() => turnTo(Math.round(L.rot)), 140);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    // A press released outside the stage still lets its disc go.
    const release = () => (live.current.pressed = null);
    addEventListener("pointerup", release);
    return () => {
      removeEventListener("pointerup", release);
      el.removeEventListener("wheel", wheel);
      clearTimeout(settle);
    };
  }, []);

  // Grab a sphere and pull it round the ring; let go and the nearest project springs to the front.
  const down = (e: PointerEvent) => {
    const L = live.current;
    const hit = (e.target as Element).closest("a.disc");
    const i = discs.current.indexOf(hit as HTMLAnchorElement);
    if (e.button === 0 && i >= 0) L.pressed = i;
    if (L.view === "orbit") {
      L.idle = 0;
      // The front disc opens, even while the ring settles from the visitor's own drag or scroll; one the auto turn is carrying there is still just being picked.
      L.armed = i >= 0 && i === L.sel && !L.auto?.isActive() ? i : null;
    }
    if (L.view !== "orbit" || e.button !== 0 || i < 0) return;
    L.drag = { i, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId, vel: 0, t: e.timeStamp, done: false };
  };
  const move = (e: PointerEvent) => {
    const L = live.current;
    if (e.pointerType === "mouse") L.pointer = { x: e.clientX, y: e.clientY };
    if (L.view === "orbit") L.idle = 0; // the ring holds still while someone is using the page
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
      turn.current?.kill();
      L.idle = 0;
    }
    if (!D.moved) return;
    // The hand's travel along the ring's tangent at the held disc, in stage units, becomes the turn.
    const g = geo();
    const k = unit();
    const dx = (e.clientX - D.x) / k;
    const dy = (e.clientY - D.y) / k;
    D.x = e.clientX;
    D.y = e.clientY;
    const th = (90 + (D.i - L.rot) * 60) * deg;
    const tx = -g.A.x * Math.sin(th) + g.B.x * Math.cos(th);
    const ty = -g.A.y * Math.sin(th) + g.B.y * Math.cos(th);
    const len = Math.hypot(tx, ty);
    // Where the ring runs steep and short (its ends) a floor on the length keeps the turn from racing.
    const dTheta = (dx * tx + dy * ty) / (len * Math.max(len, innerWidth < 768 ? 120 : 380));
    const prev = L.rot;
    L.rot -= dTheta / deg / 60;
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
      L.spinV[D.i] = D.vel;
      const goal = Math.round(L.rot); // the project nearest the front, never one past it
      turn.current?.kill();
      if (reduced()) L.rot = goal;
      else turn.current = gsap.to(L, { rot: goal, duration: 0.35, ease: "power2.out" });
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
    if (L.view === "orbit" && (i !== L.sel || (e.detail > 0 && L.armed !== i))) {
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
    L.view = next;
    L.hover = null;
    setHover(null);
    if (next === "list") {
      L.vis = projects.map((_, i) => (i === L.sel && innerWidth < 768 ? 1 : 0));
      const c = L.cur[L.sel];
      L.follow = { x: c.cx, y: c.cy };
    }
    if (next === "orbit") {
      // Land with the picked project at the front.
      turn.current?.kill();
      const base = Math.round(L.rot);
      let diff = mod(L.sel - mod(base, N), N);
      if (diff > N / 2) diff -= N;
      L.rot = base + diff;
      L.spin = L.spin.map(() => L.rot);
      L.spinV = L.spinV.map(() => 0);
    }
    setView(next);
    requestAnimationFrame(() => {
      measure();
      const r = reduced();
      L.mix.forEach((_, i) => {
        if (r) L.mix[i] = 1;
        else gsap.to(L.mix, { [i]: 1, duration: 1.3, delay: i * 0.06, ease: "none", overwrite: false });
      });
    });
  };

  /* ------------------------------------------------------------ the loader and the entrances */

  useGSAP(
    () => {
      if (!hydrated) return;
      const q = gsap.utils.selector(root);
      const L = live.current;
      const html = document.documentElement;
      const playLoader = !loaded && html.dataset.intro === "1";
      const words = SplitText.create(q("[data-intro]"), { type: "lines", mask: "lines" });

      /** The page's own entrance; `t` is where it starts on tl. */
      const entrance = (tl: gsap.core.Timeline, t: number, chars = true) => {
        L.enter = Array(N).fill(0);
        L.enter.forEach((_, i) => tl.to(L.enter, { [i]: 1, duration: 2, ease: "expo.out" }, t + 0.15 + i * 0.07));
        tl.from(q("[data-rise]"), { yPercent: 110, duration: 1.1, stagger: 0.035, ease: "expo.out" }, t + 0.35)
          .from(words.lines, { yPercent: 110, duration: 1.1, stagger: 0.06, ease: "expo.out" }, t + 0.45)
          .from(q("[data-focus]"), { scale: 0.4, duration: 1.6, ease: "expo.out" }, t + 0.9)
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
      // The discs wait off the ring from the start, so none shows in place for a frame when the loader hands off.
      L.enter = Array(N).fill(0);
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
      Promise.all([document.fonts?.ready, new Promise((r) => (document.readyState === "complete" ? r(0) : addEventListener("load", r, { once: true })))]).then(() => (ready = true));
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
      if (view === "orbit") {
        gsap.fromTo(hz.current.svg, { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.4 });
        gsap.from(q("[data-orbit-text] [data-roll]"), { yPercent: 110, duration: 1, stagger: 0.04, ease: "expo.out", delay: 0.5 });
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

  const views: View[] = ["orbit", "grid", "list"];
  const rowOn = phone ? sel : hover;

  return (
    <div ref={root} className="relative h-svh overflow-clip bg-white select-none [&[data-dragging]]:cursor-grabbing [&[data-dragging]_*]:pointer-events-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <div data-hide>
        <Nav current="work" giant />
      </div>

      {/* The wordmark, set huge and cropped by the top edge. */}
      <h1 data-wordmark data-hide className="absolute origin-top-left font-bold leading-none tracking-[-0.055em]" style={phone ? { left: 12, top: -4, fontSize: 76, zIndex: 41, scale: view === "orbit" ? "1" : "0.29", translate: view === "orbit" ? "0 0" : "4px 22px", transformOrigin: "0 0", transition: "scale 0.9s cubic-bezier(0.16,1,0.3,1), translate 0.9s cubic-bezier(0.16,1,0.3,1)" } : { left: v(14), top: v(-18), fontSize: v(168), zIndex: 41 }}>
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
      <svg ref={(el) => void (hz.current.svg = el)} aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ zIndex: 5, opacity: view === "orbit" ? 1 : 0, transition: "opacity 0.6s" }}>
        <path ref={(el) => void (hz.current.back = el)} fill="none" stroke="#000" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <path ref={(el) => void (hz.current.prog = el)} fill="none" stroke="#000" strokeWidth={1.5} pathLength={1} strokeDasharray="0 1" opacity={0} vectorEffect="non-scaling-stroke" />
      </svg>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ zIndex: 21, opacity: view === "orbit" ? 1 : 0, transition: "opacity 0.6s" }} viewBox={undefined}>
        <path ref={(el) => void (hz.current.front = el)} fill="none" stroke="#000" strokeWidth={1} vectorEffect="non-scaling-stroke" />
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
          opacity: view === "orbit" ? 1 : 0,
          scale: view === "orbit" ? "1" : "0.6",
          transition: "opacity 0.7s, scale 1s cubic-bezier(0.16,1,0.3,1)",
        }}
      >
        <TypeRings time={time} className="block w-full" />
      </div>

      {/* The focus rings that mark the front of the ring. */}
      <div ref={focus} data-hide aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ zIndex: 29, opacity: view === "orbit" ? 1 : 0, transition: "opacity 0.5s" }}>
        <div data-focus className="relative">
          <div className="absolute rounded-full border-[1.5px] border-black" style={{ width: phone ? "calc(var(--pm, 1px) * 152)" : v(262), height: phone ? "calc(var(--pm, 1px) * 152)" : v(262), translate: "-50% -50%" }} />
          <svg viewBox="0 0 290 290" className="spin-slow absolute" style={{ width: phone ? "calc(var(--pm, 1px) * 168)" : v(290), height: phone ? "calc(var(--pm, 1px) * 168)" : v(290), translate: "-50% -50%" }}>
            <circle cx={145} cy={145} r={144.5} fill="none" stroke="#000" strokeDasharray="2 7" />
          </svg>
          <div className="spin absolute" style={{ width: phone ? "calc(var(--pm, 1px) * 152)" : v(262), height: phone ? "calc(var(--pm, 1px) * 152)" : v(262), translate: "-50% -50%" }}>
            <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
          </div>
        </div>
      </div>

      {/* The six discs. Each is the link to its case study. */}
      <div data-hide>
        {projects.map((pr, i) => (
          <a
            key={pr.slug}
            ref={(el) => void (discs.current[i] = el)}
            href={`/work/${pr.slug}`}
            aria-label={`${pr.title}, ${pr.kind}`}
            data-cursor={view === "orbit" && i !== sel ? "turn" : "open"}
            data-grey="1"
            className={`disc overflow-hidden ${view === "orbit" ? "cursor-grab touch-none" : ""}`}
            style={{ width: BASE, height: BASE, opacity: 0, pointerEvents: view === "list" && !phone ? "none" : undefined }}
            onClick={(e) => onDisc(i, e)}
            onFocus={() => (view === "orbit" ? pick(i) : hoverIn(i))}
            onPointerEnter={(e) => e.pointerType === "mouse" && hoverIn(i)}
            onPointerLeave={hoverOut}
            draggable={false}
          >
            <ProjectCircle slug={pr.slug} className="size-full" paused={(view === "orbit" && i !== sel && i !== hover) || (view === "grid" && i !== (hover ?? sel))} />
          </a>
        ))}
      </div>

      {/* ---------------- Orbit (desktop): the intro, the list on the left, the labels on the ring. */}
      {view === "orbit" && !phone && (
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
          <ul data-hide className="absolute leading-[1.55]" style={{ left: v(20), top: `calc(50% + ${v(560 - 450)})`, zIndex: 42 }} onPointerLeave={hoverOut}>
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
          {/* The front disc's name and kind sit on the ring either side of it. */}
          <p data-hide className="pointer-events-none absolute font-bold" style={{ right: `calc(50% - ${v(580 - 720)})`, top: `calc(50% + ${v(611 - 450)})`, zIndex: 42 }}>
            <span className="mask">
              <span key={p.slug} className={hover !== null && hover !== sel ? "t-grey" : ""} data-roll>
                <span className="roll-in">{p.title}</span>
              </span>
            </span>
          </p>
          <p data-hide className="pointer-events-none absolute" style={{ left: `calc(50% + ${v(1003 - 720)})`, top: `calc(50% + ${v(612 - 450)})`, zIndex: 42 }}>
            <span className="mask">
              <span key={p.slug} className={hover !== null && hover !== sel ? "t-grey" : ""} data-roll>
                <span className="roll-in">{p.kind}</span>
              </span>
            </span>
          </p>
          {/* A hovered disc away from the front names itself underneath. */}
          <div ref={tag} aria-hidden className="pointer-events-none absolute left-0 top-0 text-center" style={{ zIndex: 43, opacity: hover !== null && hover !== sel ? 1 : 0, transition: "opacity 0.3s" }}>
            {hover !== null && (
              <div className="-translate-x-1/2 whitespace-nowrap leading-[1.35]">
                <span className="mask">
                  <span className="roll-in font-bold" key={hover}>
                    {projects[hover].title}
                  </span>
                </span>
                <span className="mask">
                  <span className="roll-in" key={`k${hover}`} style={{ animationDelay: "0.05s" }}>
                    {projects[hover].kind}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- Orbit (phone): the intro above, the picked project and its button below. */}
      {phone && (
        <div className="absolute inset-x-0 flex flex-col" style={{ top: 96, bottom: 64, padding: "0 16px", zIndex: 42, pointerEvents: "none" }}>
          <p data-intro data-hide className="leading-[1.35]" style={{ fontSize: 14, opacity: view === "orbit" ? 1 : 0, transition: "opacity 0.4s" }}>
            {INTRO_PHONE}
          </p>
          {view === "orbit" && (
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

      {/* ---------------- Grid: six cells the discs fly into; the braces close on the one under the pointer. */}
      {view === "grid" && (
        <>
          <div
            className="absolute grid"
            style={
              phone
                ? { left: 16, right: 16, top: 96, bottom: 120, gridTemplateColumns: "1fr 1fr", gap: 18 }
                : { left: `calc(50% - ${v(470)})`, width: v(940), top: `calc(50% - ${v(320)})`, height: v(640), gridTemplateColumns: "repeat(3, 1fr)", columnGap: v(110), rowGap: v(60) }
            }
          >
            {projects.map((pr) => (
              <div key={pr.slug} data-cell className="aspect-square self-center justify-self-center" style={{ width: phone ? "72%" : "100%", maxHeight: "100%" }} />
            ))}
          </div>
          <div ref={braces} aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 31 }}>
            <Brace side="l" className="absolute left-0 top-0" />
            <Brace side="r" className="absolute left-0 top-0" />
          </div>
          <div className="t-small absolute" style={phone ? { left: 16, bottom: 72, zIndex: 42, fontSize: 14 } : { left: v(20), top: `calc(50% + ${v(560 - 450)})`, zIndex: 42 }}>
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
            <p className="t-small t-grey mask absolute left-1/2 -translate-x-1/2" style={{ bottom: v(20), zIndex: 42 }}>
              <span data-grid-text>Click a project to open</span>
            </p>
          )}
        </>
      )}

      {/* ---------------- List: a table of the six; the picked disc trails the pointer. */}
      {view === "list" && (
        <div data-list className="absolute inset-0" style={{ zIndex: 25 }} onPointerLeave={() => (live.current.pointer = null)}>
          {!phone &&
            [548, 888, 1228].map((x) => (
              <div key={x} data-col aria-hidden className="absolute w-px" style={{ left: v(x), top: `calc(50% + ${v(200 - 450)})`, bottom: v(56), background: "var(--hair)" }} />
            ))}
          {!phone && (
            <div className="t-grey absolute" style={{ top: `calc(50% + ${v(212 - 450)})`, left: 0, right: 0, fontSize: "max(11px, calc(var(--v) * 11))" }}>
              {[
                ["Project", 20],
                ["Type", 560],
                ["In numbers", 900],
              ].map(([t, x]) => (
                <span key={t} className="mask absolute" style={{ left: v(x as number) }}>
                  <span data-cell-text>{t}</span>
                </span>
              ))}
            </div>
          )}
          <ul className="absolute inset-x-0" style={phone ? { top: 92 } : { top: `calc(50% + ${v(250 - 450)})` }} onPointerLeave={hoverOut}>
            {projects.map((pr, i) => (
              <li key={pr.slug} data-row className="relative" style={{ height: phone ? 72 : v(56) }}>
                <div data-line aria-hidden className="absolute top-0 h-px" style={{ left: phone ? 16 : 0, right: phone ? 16 : 0, background: "var(--hair)" }} />
                <a
                  href={`/work/${pr.slug}`}
                  className={`absolute inset-0 flex transition-colors duration-300 ${i === rowOn ? "text-black" : "t-grey"}`}
                  style={phone ? { flexDirection: "column", justifyContent: "center", padding: "0 16px" } : { alignItems: "center" }}
                  onPointerEnter={(e) => e.pointerType === "mouse" && hoverIn(i)}
                  onFocus={() => hoverIn(i)}
                  onClick={(e) => onDisc(i, e)}
                >
                  <span className={`mask leading-tight ${i === rowOn ? "font-bold" : ""}`} style={phone ? { fontSize: 24, letterSpacing: "-0.02em" } : { position: "absolute", left: v(20), fontSize: v(22) }}>
                    <span data-cell-text>{pr.title}</span>
                  </span>
                  <span className={`mask ${phone ? "" : "t-small"}`} style={phone ? { fontSize: 13, color: i === sel ? "#000" : undefined } : { position: "absolute", left: v(560), fontSize: "max(13px, calc(var(--v) * 15))" }}>
                    <span data-cell-text>{pr.kind}</span>
                  </span>
                  {!phone && (
                    <span className="mask" style={{ position: "absolute", left: v(900), fontSize: "max(13px, calc(var(--v) * 15))" }}>
                      <span data-cell-text>{pr.inNumbers}</span>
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
            <p className="absolute" style={{ left: 16, top: 92 + 6 * 72 + 24, fontSize: 13 }}>
              Tap again to open
            </p>
          )}
        </div>
      )}

      {/* ---------------- The view switch and the small print. */}
      <div data-hide className="t-small absolute flex" style={{ left: phone ? 16 : v(20), bottom: phone ? 22 : v(20), gap: phone ? 6 : v(4), zIndex: 44, fontSize: phone ? 14 : undefined }} role="group" aria-label="View">
        {views.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={view === w}
            onClick={() => show(w)}
            data-cursor={w}
            className={`u-draw capitalize transition-colors duration-300 ${view === w ? "font-bold" : "t-grey hover:text-black"}`}
            style={{ padding: phone ? "10px 6px 10px 0" : "4px 6px 4px 0" }}
          >
            <span className="mask">
              <span data-rise>{w}</span>
            </span>
          </button>
        ))}
      </div>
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
          <p className="t-small mask absolute" style={{ left: phone ? 16 : v(20), bottom: phone ? 24 : v(20) }}>
            <span data-rise-l>Loading six projects</span>
          </p>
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
