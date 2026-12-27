// The three other orbits: where each disc sits and the line it travels on, in the frame's own px
// (1440 x 900 on desktop, the 390 x 305 orbit box on phones). Home moves the discs there.

export type Orbit = "spiral" | "eclipse" | "gyroscope";
export type Spot = { x: number; y: number; d: number; blur: number; o: number; z: number };
type Pt = { x: number; y: number };

const RAD = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mod = (a: number, n: number) => ((a % n) + n) % n;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
/** How far disc i is from the front: 0 there, above 0 still to come, below 0 already gone. */
export const away = (i: number, p: number, n: number) => mod(i - p + n / 2, n) - n / 2;

/* The spiral grows and turns at the same rate, so it lands on itself as it moves: the line stands still and the discs travel it. */
const GROW = 1.42;
const SPIRAL = [
  { x: 730, y: 398, r: 340, a: 121, d: 280 },
  { x: 215, y: 90, r: 150, a: 110, d: 120 },
];
const onSpiral = (g: (typeof SPIRAL)[0], q: number): Pt => {
  const r = g.r * GROW ** q;
  const a = (g.a - q * 62) * RAD;
  return { x: g.x + r * Math.cos(a), y: g.y + r * Math.sin(a) };
};

/* An orbit seen from its edge. `first` is how far the nearest moon sits from the centre, `gap` the space between the rest. */
const ECLIPSE = [
  { x: 720, y: 478, d: 440, moon: 74, first: 330, gap: 128 },
  { x: 195, y: 150, d: 190, moon: 32, first: 138, gap: 42 },
];

/* A ring that tips over between stops; how open it is and how far it leans, for each project at rest. */
const GYRO = [
  { x: 740, y: 496, r: 500, d: 360, small: 86, depth: 34 },
  { x: 195, y: 150, r: 170, d: 150, small: 34, depth: 12 },
];
const POSE = [[0.5, -20], [0.54, 14], [0.3, -34], [0.56, -6], [0.42, 24], [0.48, -26], [0.34, 10], [0.54, -16], [0.44, 22], [0.56, 4]];
const onGyro = (g: (typeof GYRO)[0], p: number, t: number) => {
  const i = Math.floor(p);
  const k = smooth(p - i);
  const [ta, la] = POSE[mod(i, POSE.length)];
  const [tb, lb] = POSE[mod(i + 1, POSE.length)];
  const tilt = lerp(ta, tb, k) - 0.24 * Math.sin(Math.PI * k) ** 2 + 0.018 * Math.sin(t * 0.7);
  const lean = (lerp(la, lb, k) + 1.6 * Math.sin(t * 0.5)) * RAD;
  return (deg: number): Pt => {
    const x = g.r * Math.cos(deg * RAD);
    const y = g.r * Math.sin(deg * RAD) * tilt;
    return { x: g.x + x * Math.cos(lean) - y * Math.sin(lean), y: g.y + x * Math.sin(lean) + y * Math.cos(lean) };
  };
};

const sway = (q: number, i: number, t: number) => 0.03 * Math.min(1, Math.abs(q)) * Math.sin(t * 0.9 + i * 1.9);

/** How many dots carry the spiral on, from where the discs come in down to under a pixel, so it has no end. */
export const DEEP = 11;
/** Dot j of the deep end: the project it stands for, its place and its size. */
export function deep(phone: boolean, j: number, n: number, p: number, t: number) {
  const g = SPIRAL[phone ? 1 : 0];
  const far = j + DEEP * Math.ceil((p + n - 4 - j) / DEEP);
  const i = mod(far, n);
  const q = p - far;
  return { ...onSpiral(g, q + sway(q, i, t)), i, d: g.d * GROW ** q };
}

/** The spot a project rests on when it is picked. */
export const front = (view: Orbit, phone: boolean) => {
  const f = phone ? 1 : 0;
  if (view === "spiral") return { ...onSpiral(SPIRAL[f], 0), d: SPIRAL[f].d };
  return view === "eclipse" ? ECLIPSE[f] : GYRO[f];
};

/** Disc i of n at turn p; t is the clock that keeps it drifting at rest. */
export function place(view: Orbit, phone: boolean, i: number, n: number, p: number, t: number): Spot {
  const f = phone ? 1 : 0;
  if (view === "spiral") {
    const g = SPIRAL[f];
    const q = 3 - mod(i - p + 3, n); // above 0 it has gone past the viewer, below 0 it is still coming
    return {
      ...onSpiral(g, q + sway(q, i, t)),
      d: g.d * GROW ** q,
      blur: q > 0 ? q * 5 : Math.min(3, -q * 0.55),
      o: q > 0 ? clamp((phone ? 1.5 : 2.5) - q) : clamp(n - 3 + q),
      z: 30 + Math.round(q),
    };
  }
  const away_ = away(i, p, n);
  const a = Math.abs(away_);
  const side = Math.sign(away_) || 1;
  if (view === "eclipse") {
    const g = ECLIPSE[f];
    // Swapped in the dark: at half way the disc in front is all shadow and the moon has not faded in yet.
    if (a < 0.5) return { x: g.x, y: g.y, d: g.d, blur: 0, o: 1, z: 30 };
    return {
      x: g.x + side * (g.gap * a + (g.first - g.gap) * smooth(a)),
      y: g.y + clamp((a - 1) * 4) * g.moon * 0.055 * Math.sin(t * 1.1 + i * 1.9),
      d: g.moon,
      blur: 0,
      o: smooth((a - 0.45) / 0.3) * clamp((n / 2 - 0.1 - a) * 2.5),
      z: 12,
    };
  }
  const g = GYRO[f];
  const open = 125 / (n / 2 - 1); // degrees between neighbours on the ring; the first one stands 55 off
  const w = smooth(1 - a * 1.15); // 1 in the middle, 0 on the ring
  const deg = 90 - side * (open * a + (55 - open) * smooth(a)) + (1 - w) * 1.5 * Math.sin(t * 0.8 + i * 1.7);
  const at = onGyro(g, p, t)(deg);
  const z = Math.sin(deg * RAD);
  return {
    x: lerp(at.x, g.x, w),
    y: lerp(at.y, g.y, w),
    d: lerp(g.small + g.depth * z, g.d, w),
    blur: (1 - z) * 2.4 * (1 - w),
    o: 1,
    z: w > 0.5 ? 30 : z < 0 && w === 0 ? 10 + Math.round(z * 4) : 38,
  };
}

/** The line the discs travel, and the half of it that passes in front of the picked disc. */
export function track(view: Orbit, phone: boolean, p: number, t: number): { back: Pt[]; front: Pt[] } {
  const f = phone ? 1 : 0;
  if (view === "spiral") return { back: Array.from({ length: 675 }, (_, j) => onSpiral(SPIRAL[f], -22 + j * 0.04)), front: [] };
  if (view === "eclipse") return { back: [-3000, 4500].map((x) => ({ x, y: ECLIPSE[f].y })), front: [] };
  const at = onGyro(GYRO[f], p, t);
  const half = (a: number) => Array.from({ length: 81 }, (_, j) => at(a + j * 2.25));
  return { back: half(180), front: half(0) };
}

/**
 * How much shadow lies on disc i, and from which side: 0 is lit, 0.5 is dark. The one in front goes through a whole
 * eclipse as the next arrives; the others are thinner the further they are from it.
 */
export const shadow = (i: number, n: number, p: number, t: number) => {
  const d = away(i, p, n);
  const a = Math.abs(d);
  return a < 0.5 ? -d : -Math.sign(d) * clamp(a / n + 0.012 * Math.sin(t * 0.8 + i), 0, 0.499);
};

/** That shadow as a path: one limb of the disc, closed by an edge that swings from one side to the other. */
export const shade = (x: number, y: number, r: number, s: number) => {
  const c = Math.cos(2 * Math.PI * s);
  const n = (v: number) => v.toFixed(1);
  return `M${n(x)} ${n(y - r)}A${n(r)} ${n(r)} 0 0 ${s > 0 ? 1 : 0} ${n(x)} ${n(y + r)}A${n(Math.abs(c) * r)} ${n(r)} 0 0 ${s > 0 === c > 0 ? 0 : 1} ${n(x)} ${n(y - r)}Z`;
};
