// A disc seen edge-on is a line. That is the whole way between the two sides: Home's discs leave their ring, tip over like
// coins and stretch into the lines of the list on /automation; on the way back the lines draw in and tip open again.
// Both pages take their places from here, and one clock, t, runs 0 (the ring) to 1 (the list) or back.

export const LINES = 7;
/** How long the discs take, in seconds. */
export const CROSS_S = 1.3;
/** The t by which every disc lies on its line. From here the list page can finish the lines while its words rise. */
export const DOWN = 0.74;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => n * n * (3 - 2 * n);

/** The height of line i in a W x H window: the list's own lines on a desktop; elsewhere even ones, which the list takes to its rows. */
export function lineY(i: number, W: number, H: number) {
  const v = Math.min(W / 1440, H / 900);
  if (W >= 1280) return Math.max(H, 620) / 2 - 130 * v + i * Math.max(44, 66 * v); // .pick in globals.css
  return H * 0.32 + i * (W < 768 ? H * 0.1 : 60);
}

/** Where the disc that is `rank`th from the left of n lies down. The ring leans up to the right, so the right end takes the top line. */
export function seat(rank: number, n: number, W: number, H: number) {
  const line = LINES - 1 - Math.round((rank * (LINES - 1)) / (n - 1));
  return { line, x: W * (0.09 + (0.82 * rank) / (n - 1)), y: lineY(line, W, H), d: W * (W < 768 ? 0.14 : 0.082) };
}

/** What a line and its discs are doing at t. The lines go one after another, the top one first. */
export function pose(t: number, line: number) {
  const s = (0.28 * line) / (LINES - 1);
  const u = clamp((t - s) / 0.46);
  return {
    /** 0 on the ring, 1 at its seat. */
    fly: ease(u),
    /** The disc's height: 1 face-on, 0 edge-on. */
    tilt: Math.cos((ease(clamp((u - 0.35) / 0.65)) * Math.PI) / 2),
    /** The line: first as wide as its discs, then as wide as the list. */
    under: ease(clamp((u - 0.8) / 0.2)),
    grow: ease(clamp((t - s - 0.44) / 0.28)),
  };
}

/** From where to where line i is drawn at t: first under its discs, then out to `edge` px from either side. `size` scales the discs. */
export function span(t: number, i: number, n: number, W: number, H: number, edge: number, size = 1) {
  const on = Array.from({ length: n }, (_, r) => seat(r, n, W, H)).filter((s) => s.line === i);
  const { under, grow } = pose(t, i);
  const a = on[0].x;
  const b = on[on.length - 1].x;
  const reach = (from: number, to: number, end: number) => {
    const w = (a + b) / 2 + (from + to - (a + b) / 2) * under * size;
    return w + (end - w) * grow;
  };
  return { a: reach(a, -on[0].d / 2, edge), b: reach(b, on[0].d / 2, W - edge), y: on[0].y };
}

/** A switch between the two sides that is under way: the next page picks up where the last one stopped. */
type Crossing = {
  to: "home" | "automation";
  color: string;
  ink: string;
  dim: string;
  /** Home's clock, still running while the list page loads. */
  at?: { t: number };
  /** The list was left from further down, so there are no lines to pick up, only the colour. */
  far?: boolean;
};
let now: Crossing | null = null;
export const setCrossing = (c: Crossing | null) => void (now = c);
export const crossingTo = (to: Crossing["to"]) => (now?.to === to ? now : null);
