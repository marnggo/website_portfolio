'use client';

/**
 * AiSearchCircle: the scroll animation of "How AI Search Finds Your Answer", driven by a 0..1 `progress`.
 *
 *   0.00-0.10  hold: 25 documents, 200 passages as cards (stage 1, Chunk)
 *   0.10-0.32  cards collapse into dots, the map lifts to plane 2 (Embed)
 *   0.36-0.58  dots take their topic colour, cluster hulls draw, lift to plane 3 (Cluster)
 *   0.62-0.84  lift to plane 4, camera zooms in, the question pin drops (Retrieve)
 *   0.76-1.00  five connectors to the nearest passages draw in, then hold
 *
 * Every frame is a pure function of `progress` (no state carried between frames, no scroll listeners, no timers).
 * The SVG is built once; frames only rewrite attributes, so scrubbing in either direction is cheap and exact.
 * Fill a square parent that is clipped to a circle; all motion stays inside the central ~65% of the square.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import gsap from 'gsap';

// ---------------------------------------------------------------------------------------------------------------
// Data: 200 passages of the demo corpus, reduced to what the picture needs.
// chunks: [docIndex, passageIndexInDoc, categoryIndex, x, y] (x,y in the 0..1000 map space)
// hits/scores: the 5 passages (indexes into chunks) retrieved for "What happens when a sudden traffic spike hits my model?"
// ---------------------------------------------------------------------------------------------------------------
const DATA = {"docs":25,"cats":[{"id":"deploy","hull":[[346,393],[365,356],[394,342],[500,340],[544,347],[583,381],[592,419],[551,520],[521,566]],"at":[481,322]},{"id":"security","hull":[[642,537],[656,541],[822,644],[789,818],[710,828],[689,829],[681,818],[674,808]],"at":[725,519]},{"id":"billing","hull":[[178,501],[195,436],[220,422],[259,423],[420,531],[440,580],[232,755],[216,759],[199,743],[186,729]],"at":[282,404]},{"id":"observability","hull":[[279,747],[426,639],[490,634],[494,636],[520,685],[529,848],[532,941],[524,960],[290,766],[284,757]],"at":[453,616]},{"id":"finetune","hull":[[249,159],[250,151],[347,40],[392,51],[433,120],[424,143],[353,255],[282,204]],"at":[351,22]}],"chunks":[[0,0,0,517,420],[0,1,0,518,399],[0,2,0,576,379],[0,3,0,566,398],[0,4,0,558,412],[0,5,0,583,381],[0,6,0,582,401],[0,7,0,592,419],[1,0,0,507,355],[1,1,0,486,364],[1,2,0,386,276],[1,3,0,527,347],[1,4,0,495,374],[1,5,0,489,341],[1,6,0,500,340],[1,7,0,544,347],[2,0,0,452,425],[2,1,0,443,390],[2,2,0,423,430],[2,3,0,434,418],[2,4,0,416,421],[2,5,0,436,447],[2,6,0,451,428],[2,7,0,406,388],[3,0,0,555,509],[3,1,0,544,499],[3,2,0,558,496],[3,3,0,521,566],[3,4,0,548,490],[3,5,0,546,524],[3,6,0,505,460],[3,7,0,551,520],[4,0,0,394,342],[4,1,0,380,358],[4,2,0,367,365],[4,3,0,365,356],[4,4,0,462,342],[4,5,0,359,286],[4,6,0,346,393],[4,7,0,364,366],[5,0,1,791,801],[5,1,1,789,818],[5,2,1,779,790],[5,3,1,767,810],[5,4,1,782,814],[5,5,1,768,795],[5,6,1,775,819],[5,7,1,764,793],[6,0,1,742,672],[6,1,1,771,698],[6,2,1,736,665],[6,3,1,740,728],[6,4,1,743,693],[6,5,1,751,715],[6,6,1,717,695],[6,7,1,749,819],[7,0,1,710,828],[7,1,1,699,814],[7,2,1,674,808],[7,3,1,681,818],[7,4,1,710,808],[7,5,1,492,588],[7,6,1,710,800],[7,7,1,689,829],[8,0,1,656,541],[8,1,1,650,572],[8,2,1,649,581],[8,3,1,642,537],[8,4,1,482,471],[8,5,1,671,573],[8,6,1,665,565],[8,7,1,661,559],[9,0,1,810,652],[9,1,1,796,656],[9,2,1,802,644],[9,3,1,808,658],[9,4,1,822,644],[9,5,1,789,670],[9,6,1,792,690],[9,7,1,790,690],[10,0,2,209,745],[10,1,2,216,759],[10,2,2,242,728],[10,3,2,232,755],[10,4,2,211,752],[10,5,2,199,743],[10,6,2,221,751],[10,7,2,186,729],[11,0,2,186,481],[11,1,2,186,502],[11,2,2,178,501],[11,3,2,192,489],[11,4,2,199,518],[11,5,2,221,529],[11,6,2,257,541],[11,7,2,214,518],[12,0,2,228,466],[12,1,2,218,436],[12,2,2,259,423],[12,3,2,195,436],[12,4,2,220,422],[12,5,2,242,441],[12,6,2,196,436],[12,7,2,206,457],[13,0,2,304,521],[13,1,2,420,531],[13,2,2,558,363],[13,3,2,440,580],[13,4,2,414,521],[13,5,2,324,122],[13,6,2,264,501],[13,7,2,430,487],[14,0,2,393,570],[14,1,2,340,563],[14,2,2,382,605],[14,3,2,371,593],[14,4,2,408,598],[14,5,2,374,575],[14,6,2,359,575],[14,7,2,367,593],[15,0,3,356,721],[15,1,3,325,715],[15,2,3,284,757],[15,3,3,287,748],[15,4,3,314,761],[15,5,3,280,727],[15,6,3,290,766],[15,7,3,279,747],[16,0,3,426,639],[16,1,3,417,663],[16,2,3,458,637],[16,3,3,431,675],[16,4,3,424,696],[16,5,3,443,705],[16,6,3,429,678],[16,7,3,409,689],[17,0,3,506,876],[17,1,3,514,889],[17,2,3,500,870],[17,3,3,506,825],[17,4,3,529,848],[17,5,3,517,850],[17,6,3,521,869],[17,7,3,505,866],[18,0,3,524,960],[18,1,3,512,946],[18,2,3,500,930],[18,3,3,519,943],[18,4,3,527,951],[18,5,3,532,941],[18,6,3,514,936],[18,7,3,494,928],[19,0,3,490,634],[19,1,3,514,701],[19,2,3,520,685],[19,3,3,495,657],[19,4,3,494,636],[19,5,3,515,678],[19,6,3,485,708],[19,7,3,516,778],[20,0,4,337,181],[20,1,4,316,181],[20,2,4,332,236],[20,3,4,337,237],[20,4,4,356,171],[20,5,4,361,236],[20,6,4,353,255],[20,7,4,379,208],[21,0,4,418,125],[21,1,4,424,143],[21,2,4,393,172],[21,3,4,402,125],[21,4,4,411,144],[21,5,4,433,120],[21,6,4,422,142],[21,7,4,380,180],[22,0,4,274,166],[22,1,4,292,154],[22,2,4,249,159],[22,3,4,250,151],[22,4,4,276,161],[22,5,4,259,167],[22,6,4,297,196],[22,7,4,282,204],[23,0,4,380,76],[23,1,4,394,58],[23,2,4,394,102],[23,3,4,363,47],[23,4,4,347,40],[23,5,4,392,51],[23,6,4,369,51],[23,7,4,352,57],[24,0,4,355,136],[24,1,4,355,84],[24,2,4,340,136],[24,3,4,391,132],[24,4,4,345,104],[24,5,4,349,122],[24,6,4,341,137],[24,7,4,345,188]],"hits":[4,112,10,162,36],"scores":[0.187,0.179,0.177,0.169,0.167]} as {
  docs: number;
  cats: { id: string; hull: [number, number][]; at: [number, number] }[];
  chunks: [number, number, number, number, number][];
  hits: number[];
  scores: number[];
};

const CAT_LABEL: Record<string, { text: string; anchor: 'start' | 'middle' | 'end' }> = {
  deploy: { text: 'DEPLOYMENT', anchor: 'start' },
  security: { text: 'SECURITY', anchor: 'start' },
  billing: { text: 'BILLING', anchor: 'end' },
  observability: { text: 'MONITORING', anchor: 'end' },
  finetune: { text: 'FINE-TUNING', anchor: 'middle' },
};

const PALETTE = {
  dark: { canvas: '#0f1116', raised: '#161920', line: '#272c36', faint: '#3d4350', muted: '#8a91a0', strong: '#f2f4f7', deploy: '#6f8bff', security: '#ff6a5a', billing: '#f0b43a', observability: '#2cc49e', finetune: '#b388ff' },
  light: { canvas: '#e3e7ef', raised: '#edf0f5', line: '#c5ccd9', faint: '#9aa2b2', muted: '#5b6374', strong: '#262b35', deploy: '#3d5ef0', security: '#e8473a', billing: '#a87300', observability: '#0b8a6c', finetune: '#8b4ef0' },
} as const;

// ---------------------------------------------------------------------------------------------------------------
// Geometry. Map space is 1000x1000; the stack is drawn isometrically into a 1000x1000 viewBox.
// ---------------------------------------------------------------------------------------------------------------
const COS = Math.sqrt(3) / 2;
const PLANE = 330; // projected edge of one plane
const K = PLANE / 1000;
const GAP = 100; // vertical distance between planes
const CX = 500;
const TOP = (1000 - (PLANE + 3 * GAP)) / 2; // stack centred vertically
const planeTop = (n: number) => TOP + (4 - n) * GAP;
const iso = (n: number) => `matrix(${COS * K} ${0.5 * K} ${-COS * K} ${0.5 * K} ${CX} ${planeTop(n)})`;
const R = 14; // dot radius, map units

const TILE = 168;
const PITCH = 184;
const ORIGIN = 40;
const PAD = 10;
const GUT = 8;
const ROWS = Math.ceil(Math.max(...Array.from({ length: DATA.docs }, (_, d) => DATA.chunks.filter((c) => c[0] === d).length)) / 2);
const CARD_W = (TILE - 2 * PAD - GUT) / 2;
const CARD_H = (TILE - 2 * PAD - (ROWS - 1) * GUT) / ROWS;
const docXY = (d: number): [number, number] => [ORIGIN + (d % 5) * PITCH, ORIGIN + Math.floor(d / 5) * PITCH];
const GRID: [number, number][] = DATA.chunks.map(([d, i]) => {
  const [x, y] = docXY(d);
  return [x + PAD + (i % 2) * (CARD_W + GUT) + CARD_W / 2, y + PAD + Math.floor(i / 2) * (CARD_H + GUT) + CARD_H / 2];
});
const POS: [number, number][] = DATA.chunks.map((c) => [c[3], c[4]]);
const N = DATA.chunks.length;

// Query point: similarity-weighted centroid of the 5 hits. Camera frames it with them (zoom at most 2.5x).
const HIT_PTS = DATA.hits.map((i) => POS[i]);
const wsum = DATA.scores.reduce((a, b) => a + b, 0);
const AT: [number, number] = [
  HIT_PTS.reduce((a, p, i) => a + (p[0] * DATA.scores[i]) / wsum, 0),
  HIT_PTS.reduce((a, p, i) => a + (p[1] * DATA.scores[i]) / wsum, 0),
];
const CAM = (() => {
  const pts = [AT, ...HIT_PTS];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(2.5, Math.max(1, 1000 / (Math.max(x1 - x0, y1 - y0) + 160)));
  const clamp = (t: number) => Math.min(0, Math.max(1000 - 1000 * scale, t));
  return { scale, x: clamp(500 - (scale * (x0 + x1)) / 2), y: clamp(500 - (scale * (y0 + y1)) / 2) };
})();
const hullPath = (h: [number, number][]) => `M${h.map((p) => p.join(',')).join('L')}Z`;
const perimeter = (h: [number, number][]) => h.reduce((s, p, i) => s + Math.hypot(p[0] - h[(i + 1) % h.length][0], p[1] - h[(i + 1) % h.length][1]), 0);
const HULL_LEN = DATA.cats.map((c) => perimeter(c.hull));
const HIT = new Set(DATA.hits);
const LINK_LEN = DATA.hits.map((i) => Math.hypot(POS[i][0] - AT[0], POS[i][1] - AT[1]));
const LINK_K = (() => {
  const [lo, hi] = [Math.min(...DATA.scores), Math.max(...DATA.scores)];
  return DATA.scores.map((s) => (hi > lo ? (s - lo) / (hi - lo) : 1));
})();

// ---------------------------------------------------------------------------------------------------------------
// Timeline: pure helpers over progress.
// ---------------------------------------------------------------------------------------------------------------
const { clamp } = gsap.utils;
const c01 = (v: number) => clamp(0, 1, v);
const seg = (p: number, a: number, b: number) => c01((p - a) / (b - a));
const inOut = gsap.parseEase('power2.inOut');
const out = gsap.parseEase('power3.out');
const drop = gsap.parseEase('back.out(1.8)');
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const A: [number, number] = [0.1, 0.32];
const B: [number, number] = [0.36, 0.58];
const C: [number, number] = [0.62, 0.84];

interface Dom {
  nodes: SVGGElement[];
  cats: SVGGElement[];
  cards: SVGGElement[];
  dots: SVGCircleElement[];
  lift: SVGGElement;
  tiles: SVGElement;
  clip: SVGGElement;
  cam: SVGGElement;
  planes: SVGGElement[];
  planeFill: SVGRectElement[];
  planeEdge: SVGRectElement[];
  ghosts: SVGGElement[];
  hulls: SVGPathElement[];
  labels: SVGGElement[];
  links: SVGLineElement[];
  marker: SVGGElement;
}

const all = <T extends Element>(root: Element, sel: string) => Array.from(root.querySelectorAll<T>(sel));
const one = <T extends Element>(root: Element, sel: string) => root.querySelector<T>(sel)!;
// Nodes sit grouped by topic in the DOM; index them by passage number.
const collect = (r: Element): Dom => {
  const nodes = all<SVGGElement>(r, '[data-node]').sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i));
  return {
  nodes,
  cats: all(r, '[data-cat]'),
  cards: nodes.map((n) => one<SVGGElement>(n, '[data-card]')),
  dots: nodes.map((n) => one<SVGCircleElement>(n, '[data-dot]')),
  lift: one(r, '[data-lift]'),
  tiles: one(r, '[data-live-tiles]'),
  clip: one(r, '[data-clip]'),
  cam: one(r, '[data-cam]'),
  planes: all(r, '[data-plane]'),
  planeFill: all(r, '[data-plane-fill]'),
  planeEdge: all(r, '[data-plane-edge]'),
  ghosts: all(r, '[data-ghost]'),
  hulls: all(r, '[data-hull]'),
  labels: all(r, '[data-label]'),
  links: all(r, '[data-link]'),
  marker: one(r, '[data-marker]'),
  };
};

/** Writes the frame for `p` (0..1). Reads nothing but `p`. */
function frame(d: Dom, p: number, clipId: string) {
  const ua = seg(p, ...A);
  const ea = inOut(ua);
  const eb = inOut(seg(p, ...B));
  const ec = inOut(seg(p, ...C));
  const s = ea + eb + ec; // continuous stage, 0 (Chunk) .. 3 (Retrieve)
  const cam = { x: lerp(0, CAM.x, ec), y: lerp(0, CAM.y, ec), scale: lerp(1, CAM.scale, ec) };
  const lift = -GAP * s;

  d.lift.setAttribute('transform', `translate(0 ${lift})`);
  d.tiles.setAttribute('opacity', String(1 - ea));
  d.clip.setAttribute('clip-path', ec > 0 ? `url(#${clipId})` : '');
  d.cam.setAttribute('transform', `translate(${cam.x} ${cam.y}) scale(${cam.scale})`);

  for (let i = 0; i < N; i++) {
    const t = inOut(c01((ua - 0.25 * (i / (N - 1))) / 0.75)); // slight per-passage stagger
    const [gx, gy] = GRID[i];
    const [px, py] = POS[i];
    d.nodes[i].setAttribute('transform', `translate(${lerp(gx, px, t)} ${lerp(gy, py, t)})`);
    d.cards[i].setAttribute('transform', `scale(${lerp(1, 0.15, t)})`);
    d.cards[i].setAttribute('opacity', String(1 - t));
    d.dots[i].setAttribute('opacity', String(c01((t - 0.5) / 0.5) * (HIT.has(i) ? 1 : 1 - 0.78 * ec)));
  }
  // dot colour: grey at Embed, topic colour from Cluster on
  d.cats.forEach((g) => {
    g.style.fill = `color-mix(in srgb, var(--c-${g.dataset.cat}) ${eb * 100}%, var(--muted))`;
  });

  const hullSw = 5 / cam.scale;
  d.hulls.forEach((h, i) => {
    const t = out(c01((eb - 0.1 - i * 0.06) / 0.5));
    h.setAttribute('stroke-dasharray', String(HULL_LEN[i]));
    h.setAttribute('stroke-dashoffset', String(HULL_LEN[i] * (1 - t)));
    h.setAttribute('stroke-width', String(hullSw));
    h.setAttribute('fill-opacity', String(0.1 * t));
    h.setAttribute('stroke-opacity', String(0.75 * t));
  });

  d.planes.forEach((g, i) => {
    const delta = s - i; // 0 when this plane is the current one
    g.setAttribute('opacity', String(delta <= 0 ? 1 + 0.5 * Math.max(delta, -1) : 1 - 0.68 * Math.min(delta, 1)));
    d.planeFill[i].setAttribute('fill-opacity', String(i === 0 ? 1 : c01(s - (i - 1))));
    d.planeEdge[i].setAttribute('stroke-opacity', String(1 - c01(Math.abs(delta))));
  });
  d.ghosts.forEach((g, i) => g.setAttribute('opacity', String(c01(s - i))));

  const proj = (u: number, v: number): [number, number] => {
    const x = u * cam.scale + cam.x;
    const y = v * cam.scale + cam.y;
    return [CX + (x - y) * COS * K, planeTop(1) + (x + y) * 0.5 * K];
  };
  const margin = (u: number, v: number) => {
    const x = u * cam.scale + cam.x;
    const y = v * cam.scale + cam.y;
    return c01(Math.min(x, 1000 - x, y, 1000 - y) / 60);
  };
  d.labels.forEach((g, i) => {
    const [x, y] = proj(...DATA.cats[i].at);
    g.setAttribute('transform', `translate(${x} ${y})`);
    g.setAttribute('opacity', String(c01((eb - 0.55) / 0.45) * margin(...DATA.cats[i].at)));
  });

  const linkSw = 1 / (K * cam.scale);
  const ul = seg(p, 0.76, 1);
  d.links.forEach((l, i) => {
    const t = out(c01((ul - i * 0.12) / 0.52));
    l.setAttribute('stroke-dasharray', String(LINK_LEN[i]));
    l.setAttribute('stroke-dashoffset', String(LINK_LEN[i] * (1 - t)));
    l.setAttribute('stroke-width', String((1.2 + 2.4 * LINK_K[i]) * linkSw));
    l.setAttribute('opacity', String(t * (0.3 + 0.6 * LINK_K[i])));
  });

  const m = seg(p, 0.66, 0.86);
  const [mx, my] = proj(...AT);
  d.marker.setAttribute('transform', `translate(${mx} ${my - (1 - drop(m)) * 110})`);
  d.marker.setAttribute('opacity', String(c01(m * 4)));
}

// ---------------------------------------------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------------------------------------------
const reducedSub = (cb: () => void) => {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const reducedNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AiSearchCircle({ progress, theme = 'dark' }: { progress: number; theme?: 'dark' | 'light' }) {
  const root = useRef<HTMLDivElement>(null);
  const dom = useRef<Dom | null>(null);
  const [visible, setVisible] = useState(true);
  const reduced = useSyncExternalStore(reducedSub, reducedNow, () => false);
  const uid = 'aisc' + useId().replace(/[^\w-]/g, '');
  const p = reduced ? 1 : c01(Number.isFinite(progress) ? progress : 0);

  useLayoutEffect(() => {
    dom.current = collect(root.current!);
  }, []);
  useLayoutEffect(() => {
    if (visible && dom.current) frame(dom.current, p, uid + 'clip');
  }, [p, visible, uid]);
  // Nothing is written while the circle is offscreen; the current progress is applied when it returns.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  const pal = PALETTE[theme];
  const vars = {
    '--canvas': pal.canvas, '--raised': pal.raised, '--line': pal.line, '--faint': pal.faint, '--muted': pal.muted, '--strong': pal.strong,
    '--c-deploy': pal.deploy, '--c-security': pal.security, '--c-billing': pal.billing, '--c-observability': pal.observability, '--c-finetune': pal.finetune,
  } as React.CSSProperties;
  // Built once per theme: frames rewrite attributes directly, so per-frame renders must not reconcile 200 nodes.
  const svg = useMemo(() => {
  const GRID_LINES = [125, 250, 375, 500, 625, 750, 875];
  const byCat = (k: number) => DATA.chunks.map((c, i) => ({ c, i })).filter(({ c }) => c[2] === k);
  return (
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">
        <defs>
          <clipPath id={uid + 'clip'}>
            <rect width={1000} height={1000} />
          </clipPath>
          <g id={uid + 'tiles'}>
            {Array.from({ length: DATA.docs }, (_, d) => {
              const [x, y] = docXY(d);
              return <rect key={d} x={x} y={y} width={TILE} height={TILE} rx={6} fill="var(--canvas)" stroke="var(--faint)" vectorEffect="non-scaling-stroke" />;
            })}
          </g>
          {DATA.cats.map((cat, k) => (
            <g key={cat.id} id={`${uid}dots${k}`}>
              {byCat(k).map(({ c, i }) => (
                <circle key={i} cx={c[3]} cy={c[4]} r={R} />
              ))}
            </g>
          ))}
        </defs>

        {/* The four planes. Plane n keeps a faded copy of what the map showed there. */}
        {[1, 2, 3, 4].map((n) => (
          <g key={n} data-plane transform={iso(n)} pointerEvents="none">
            <rect data-plane-fill width={1000} height={1000} fill="var(--raised)" stroke="var(--faint)" vectorEffect="non-scaling-stroke" />
            {GRID_LINES.map((g) => (
              <path key={g} d={`M${g} 0V1000M0 ${g}H1000`} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
            ))}
            <rect data-plane-edge width={1000} height={1000} fill="none" stroke="var(--strong)" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
            {n === 1 && (
              <g data-ghost>
                <use href={`#${uid}tiles`} />
              </g>
            )}
            {n === 2 && (
              <g data-ghost>
                {DATA.cats.map((_, k) => (
                  <use key={k} href={`#${uid}dots${k}`} fill="var(--muted)" />
                ))}
              </g>
            )}
            {n === 3 && (
              <g data-ghost>
                {DATA.cats.map((cat) => (
                  <path key={cat.id} d={hullPath(cat.hull)} fill={`var(--c-${cat.id})`} fillOpacity={0.1} stroke={`var(--c-${cat.id})`} strokeOpacity={0.7} strokeWidth={5} strokeLinejoin="round" />
                ))}
                {DATA.cats.map((cat, k) => (
                  <use key={k} href={`#${uid}dots${k}`} fill={`var(--c-${cat.id})`} />
                ))}
              </g>
            )}
            {n === 4 && <g data-ghost />}
          </g>
        ))}

        {/* The live map: rides up the stack with the current stage. */}
        <g data-lift>
          <g transform={iso(1)}>
            <g data-clip>
              <g data-cam>
                <g data-live-tiles>
                  <use href={`#${uid}tiles`} />
                </g>
                {DATA.cats.map((cat) => (
                  <path key={cat.id} data-hull d={hullPath(cat.hull)} fill={`var(--c-${cat.id})`} stroke={`var(--c-${cat.id})`} strokeLinejoin="round" />
                ))}
                {DATA.cats.map((cat, k) => (
                  <g key={cat.id} data-cat={cat.id}>
                    {byCat(k).map(({ i }) => (
                      <g key={i} data-node data-i={i}>
                        <g data-card>
                          <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={3} fill="var(--raised)" stroke="var(--faint)" vectorEffect="non-scaling-stroke" />
                          {[0.78, 0.9, 0.55].map((f, j) => (
                            <rect key={j} x={-CARD_W / 2 + 6} y={-CARD_H / 2 + 6 + j * 7} width={(CARD_W - 12) * f} height={3} rx={1.5} fill="var(--line)" />
                          ))}
                        </g>
                        <circle data-dot r={R} />
                      </g>
                    ))}
                  </g>
                ))}
                {DATA.hits.map((h) => (
                  <line key={h} data-link x1={AT[0]} y1={AT[1]} x2={POS[h][0]} y2={POS[h][1]} stroke="var(--strong)" strokeLinecap="round" />
                ))}
              </g>
            </g>
          </g>
          {/* Upright (outside the iso skew): topic labels and the question pin. */}
          {DATA.cats.map((cat) => {
            const l = CAT_LABEL[cat.id];
            const dx = l.anchor === 'start' ? 14 : l.anchor === 'end' ? -14 : 0;
            return (
              <g key={cat.id} data-label>
                <text x={dx} y={-12} textAnchor={l.anchor} fontSize={19} fontWeight={600} letterSpacing="0.05em" fill="var(--strong)" stroke="var(--canvas)" strokeWidth={6} paintOrder="stroke">
                  <tspan fill={`var(--c-${cat.id})`}>● </tspan>
                  {l.text}
                </text>
              </g>
            );
          })}
          <g data-marker>
            <line y1={-6} y2={-62} stroke="var(--strong)" strokeWidth={2} />
            <rect x={-4} y={-70} width={8} height={8} fill="var(--strong)" />
            <ellipse rx={14} ry={8} fill="var(--strong)" stroke="var(--canvas)" strokeWidth={3} />
            <ellipse rx={4.5} ry={2.5} fill="var(--canvas)" />
            <text x={12} y={-74} fontSize={19} fontWeight={600} letterSpacing="0.05em" fill="var(--strong)" stroke="var(--canvas)" strokeWidth={6} paintOrder="stroke">
              YOUR QUESTION
            </text>
          </g>
        </g>
      </svg>
  );
  }, [uid]);

  return (
    <div ref={root} role="img" aria-label="Animation: documents are split into passages, embedded as points, clustered by topic, then a question retrieves its five nearest passages." style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: 'var(--canvas)', ...vars }}>
      {svg}
    </div>
  );
}
