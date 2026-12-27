"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DRIVER_RING, DRIVERS } from "@/data/drivers";
import { AiSearchCircle } from "@/components/AiSearchCircle";
import { LoopPaused, useLoop, wave } from "@/lib/useLoop";

// Positions are Figma px inside the 600 x 600 circle, turned into percentages so the
// same art draws the big circle (600) and the list miniature (115).
const pc = (n: number) => `${(n / 600) * 100}%`;
const box = (l: number, t: number, w: number, h = w): CSSProperties => ({
  position: "absolute",
  left: pc(l),
  top: pc(t),
  width: pc(w),
  height: pc(h),
});
const TAU = Math.PI * 2;
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function Svg({ src, style, w = 600, h = w }: { src: string; style: CSSProperties; w?: number; h?: number }) {
  return <Image src={src} alt="" width={w} height={h} unoptimized style={style} draggable={false} />;
}

/* ---------------------------------------------------------------- Shader Studio */

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(p, 0.0, 1.0); }`;
// Warps the Figma render as liquid. Every term turns a whole number of times per loop, so it loops seamlessly.
const FRAG = `precision mediump float;
uniform sampler2D tex; uniform float ph; varying vec2 uv;
void main(){
  vec2 c = uv - 0.5; float d = length(c);
  float a = ph * 6.2831853;
  vec2 w = vec2(sin(uv.y * 9.0 + a) + sin(uv.y * 5.0 + uv.x * 4.0 - a),
                cos(uv.x * 8.0 - a) + sin(uv.x * 6.0 + uv.y * 3.0 + 2.0 * a)) * 0.014;
  vec4 col = texture2D(tex, uv + w * smoothstep(0.5, 0.38, d));
  float edge = smoothstep(0.5, 0.496, d);
  gl_FragColor = vec4(col.rgb, 1.0) * edge;
}`;

function ShaderStudio() {
  const host = useRef<HTMLDivElement>(null);
  const draw = useRef<((ph: number) => void) | null>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A fresh canvas per run: a context lost in cleanup cannot be reused.
    const el = host.current!.appendChild(document.createElement("canvas"));
    el.className = "absolute inset-0 size-full opacity-0";
    const gl = el.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!gl) return void el.remove(); // the Figma image underneath stays
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ph = gl.getUniformLocation(prog, "ph");

    let ready = false;
    const img = new window.Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
    };
    img.src = "/figma/circle-shader.png";

    const ro = new ResizeObserver(() => {
      const size = Math.min(1200, Math.round(el.clientWidth * devicePixelRatio));
      el.width = el.height = size;
      gl.viewport(0, 0, size, size);
    });
    ro.observe(el);
    draw.current = (p) => {
      if (!ready) return;
      gl.uniform1f(ph, p);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      el.style.opacity = "1";
    };
    return () => {
      draw.current = null;
      ro.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      el.remove();
    };
  }, []);

  useLoop(host, (t) => draw.current?.((t / 8) % 1));

  // The canvas goes in on top and shows once its first frame is drawn, so there is no blank flash.
  return (
    <div ref={host} className="absolute inset-0">
      <Image src="/figma/circle-shader.png" alt="" fill sizes="600px" />
    </div>
  );
}

/* ---------------------------------------------------------------- Traffic Jam */

// Figma draws five jams. Even spacing is where they clear: the drivers ease between the two.
const N_DRIVERS = DRIVERS.length;
const STEP = 360 / N_DRIVERS;
const EVEN0 = DRIVERS.reduce((s, [a], i) => s + a - i * STEP, 0) / N_DRIVERS;
const JAM = DRIVERS.map(([a], i) => a - (EVEN0 + i * STEP));
const LAP = 8; // seconds per lap, and per jam-clear-jam loop

function TrafficJam() {
  const root = useRef<HTMLDivElement>(null);
  const stressed = useRef<SVGGElement>(null);
  const happy = useRef<SVGGElement>(null);

  useLoop(root, (t) => {
    const jam = wave(t, LAP); // 1 = Figma's jams, 0 = even traffic
    const spin = (t / LAP) * 360;
    root.current!.querySelectorAll<SVGCircleElement>("[data-driver]").forEach((c, i) => {
      c.setAttribute("transform", `rotate(${EVEN0 + i * STEP + JAM[i] * jam + spin} 300 300)`);
    });
    stressed.current!.style.opacity = String(clamp01(jam * 1.6 - 0.3));
    happy.current!.style.opacity = String(clamp01(1.3 - jam * 1.6));
  });

  return (
    <div ref={root} className="absolute inset-0">
      <Svg src="/figma/tj-circle.svg" style={box(0, 0, 600)} />
      <Svg src="/figma/tj-road.svg" style={box(56, 56, 488)} />
      <Svg src="/figma/tj-face.svg" style={box(196, 196, 208)} />
      <svg viewBox="0 0 600 600" className="absolute inset-0 size-full overflow-visible">
        {DRIVERS.map(([a, fill], i) => (
          <circle key={i} data-driver cx={300 + DRIVER_RING} cy={300} r={9} fill={fill} transform={`rotate(${a} 300 300)`} />
        ))}
        {/* Face features 100 x 67 at (250, 267): Figma's stressed face, and a relaxed one for clear roads. */}
        <g transform="translate(250 267)" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <g ref={stressed} stroke="#FF5A4B">
            <path d="M3 3L17 13L3 23" />
            <path d="M97 3L83 13L97 23" />
            <rect x={22} y={59} width={56} height={8} rx={4} fill="#FF5A4B" stroke="none" />
          </g>
          <g ref={happy} stroke="#17715A" opacity={0}>
            <path d="M3 18Q10 6 17 18" />
            <path d="M83 18Q90 6 97 18" />
            <path d="M24 54Q50 74 76 54" strokeWidth={8} />
          </g>
        </g>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- Air Theremin */

function AirTheremin() {
  const root = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useLoop(root, (t) => {
    // A slow figure eight across the note lines (8 s), the glow breathing twice per loop.
    const x = 70 * Math.sin((TAU * t) / 8);
    const y = 45 * Math.sin((2 * TAU * t) / 8);
    note.current!.style.transform = `translate(${x / 6}%, ${y / 6}%)`;
    const b = 1 - wave(t, 4);
    glow.current!.style.transform = `scale(${1 + 0.14 * b})`;
    glow.current!.style.opacity = String(1 - 0.35 * b);
  });

  return (
    <div ref={root} className="absolute inset-0">
      <Svg src="/figma/at-circle.svg" style={box(0, 0, 600)} />
      <Svg src="/figma/at-notelines.svg" w={600} h={501} style={box(0, 49, 600, 501)} />
      <div ref={note} className="absolute inset-0">
        <div ref={glow} style={box(210, 100, 300)}>
          {/* A picture, not the SVG gradient: the graphics card stops for a moment the first time it draws that. */}
          <Svg src="/figma/at-glow.webp" w={300} style={{ width: "100%", height: "100%" }} />
        </div>
        <Svg src="/figma/at-note.svg" w={60} style={box(330, 220, 60)} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- AI Search */

// [seconds, progress]: each layer change takes 0.5 s, then holds 1 s so it reads; the end holds longer, then rewinds.
// Progress stages (see AiSearchCircle): chunk to 0.10, embed to 0.34, cluster to 0.60, retrieve and links to 1.
const AI_KEYS: [number, number][] = [
  [0, 0.1], [0.5, 0.34], [1.5, 0.34], [2, 0.6], [3, 0.6], [3.5, 0.84], [4, 1], [5.5, 1], [6.3, 0.1], [7.3, 0.1],
];
const AI_LOOP = AI_KEYS[AI_KEYS.length - 1][0];

/** Plays on its own and ignores the mouse. */
function AiSearch() {
  const root = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0.1);

  useLoop(root, (t) => {
    const ph = t % AI_LOOP;
    const i = AI_KEYS.findIndex(([k]) => k > ph);
    if (i < 1) return; // a NaN or edge phase: keep the last frame
    const [t0, p0] = AI_KEYS[i - 1];
    const [t1, p1] = AI_KEYS[i];
    setP(p0 + (p1 - p0) * easeInOut((ph - t0) / (t1 - t0)));
  });

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden rounded-full">
      <AiSearchCircle progress={p} theme="light" />
    </div>
  );
}

/* ---------------------------------------------------------------- Splice */

// 3 x 5 pixel digits for the Splice run clock.
const DIGITS: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["110", "010", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "001", "001", "001"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

/** Splice display: 22px cells on a 25px pitch, digits 95px apart, the dot takes 45px. */
export function PixelClock({ value }: { value: string }) {
  const cells: [number, number][] = [];
  let x = 0;
  for (const ch of value) {
    if (ch === ".") {
      cells.push([x, 4]);
      x += 45;
      continue;
    }
    DIGITS[ch].forEach((row, r) => [...row].forEach((on, c) => on === "1" && cells.push([x + c * 25, r])));
    x += 95;
  }
  const width = x - (value.endsWith(".") ? 45 : 95) + 72;
  const left = 300 - width / 2;
  return (
    <>
      {cells.map(([cx, r]) => (
        <span key={`${cx}-${r}`} className="bg-white" style={box(left + cx, 239 + r * 25, 22)} />
      ))}
    </>
  );
}

const RUN = 23.8;

function Splice() {
  const root = useRef<HTMLDivElement>(null);
  const [v, setV] = useState(RUN);
  const [lit, setLit] = useState(true);

  useLoop(root, (t) => {
    // 6 s, starting on the Figma frame: hold 23.8, blink three times, count up from 0.0.
    const ph = t % 6;
    const counting = ph >= 2.8;
    setV(counting ? Math.floor(((ph - 2.8) / 3.2) * RUN * 10) / 10 : RUN);
    setLit(counting || ph < 1.6 || Math.floor((ph - 1.6) / 0.2) % 2 === 1);
  });

  return (
    <div ref={root} className="absolute inset-0">
      <Svg src="/figma/atlas-circle.svg" style={box(0, 0, 600)} />
      <svg viewBox="0 0 516 516" style={box(42, 42, 516)} className="overflow-visible">
        <circle cx={258} cy={258} r={255} strokeWidth={6} stroke="#3A3A3A" fill="none" />
        {/* The dial ticks once per counted second. */}
        {v < RUN && (
          <circle
            cx={258}
            cy={258}
            r={255}
            strokeWidth={6}
            stroke="#E4E4DE"
            fill="none"
            pathLength={24}
            strokeDasharray={`${Math.floor(v)} 24`}
            transform="rotate(-90 258 258)"
          />
        )}
      </svg>
      <div className={lit ? "" : "opacity-0"}>
        <PixelClock value={v.toFixed(1)} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Koigiri */

// The site's own 山 on a 1000 grid, and its move: in through the middle stroke and back out.
const YAMA = "M64 960V306H246V736H407V70H593V736H754V306H936V960H754V896H246V960Z";
/** z = 0: the whole kanji, centred. z = 1: the middle stroke fills the circle. */
const yamaAt = (z: number) => {
  const s = 0.42 * (3.6 / 0.42) ** z;
  return `translate(${300 - 498 * s} ${300 - (515 - 33 * z) * s}) scale(${s})`;
};

function Koigiri() {
  const root = useRef<HTMLDivElement>(null);
  const kanji = useRef<SVGPathElement>(null);
  const photo = useRef<SVGImageElement>(null);
  const clip = useId();

  useLoop(root, (t) => {
    const out = wave(t, 10); // 1 = the whole kanji, 0 = inside the photograph
    kanji.current!.setAttribute("transform", yamaAt(easeInOut(1 - out)));
    photo.current!.setAttribute("transform", `translate(300 300) scale(${1 + 0.2 * out}) translate(-300 -300)`);
  });

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden rounded-full">
      <svg viewBox="0 0 600 600" className="size-full">
        <clipPath id={clip}>
          <path ref={kanji} d={YAMA} transform={yamaAt(0)} />
        </clipPath>
        <rect width={600} height={600} fill="#F6C22D" />
        <g clipPath={`url(#${clip})`}>
          <image ref={photo} href="/figma/koigiri-mountain.webp" width={600} height={600} />
        </g>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- Plum */

function Plum() {
  const root = useRef<HTMLDivElement>(null);
  const blue = useRef<SVGGElement>(null);
  const fruit = useRef<SVGGElement>(null);

  useLoop(root, (t) => {
    const off = wave(t, 8); // 1 = the plates apart, 0 = printed in register
    blue.current!.setAttribute("transform", `translate(${-62 * off} ${66 * off})`);
    fruit.current!.setAttribute("transform", `translate(${20 * off} ${-18 * off}) rotate(${4 * off} 300 310)`);
  });

  return (
    <div ref={root} className="absolute inset-0 isolate overflow-hidden rounded-full">
      <svg viewBox="0 0 600 600" className="size-full">
        <rect width={600} height={600} fill="#FFDDE0" />
        <g ref={blue} transform="translate(-62 66)" style={{ mixBlendMode: "multiply" }}>
          <image href="/figma/plum-shadow.webp" x={130} y={150} width={340} height={331} />
        </g>
        <g ref={fruit} transform="translate(20 -18) rotate(4 300 310)">
          <path d="M318 172C318 138 330 112 352 94" stroke="#4B5FF2" strokeWidth={9} strokeLinecap="round" fill="none" />
          <circle cx={354} cy={92} r={10} fill="#4B5FF2" />
          <image href="/figma/plum-fruit.webp" x={130} y={150} width={340} height={331} />
        </g>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- Second Tide */

const HIGH = 300; // the water's top edge at high tide
const EBB = 95; // how far it falls
// Swells 150 wide, one more than the circle needs, so the surface can drift by a whole swell and loop.
const SWELL = `M-150 0${"q37.5 -14 75 0t75 0".repeat(6)}V600H-150Z`;

function SecondTide() {
  const root = useRef<HTMLDivElement>(null);
  const boat = useRef<SVGGElement>(null);
  const water = useRef<SVGPathElement>(null);
  const gauge = useRef<SVGRectElement>(null);

  useLoop(root, (t) => {
    const y = HIGH + EBB * (1 - wave(t, 12));
    water.current!.setAttribute("transform", `translate(${((t / 4) % 1) * 150} ${y})`);
    boat.current!.setAttribute("transform", `translate(0 ${y + 3 * Math.sin((TAU * t) / 3)}) rotate(${1.2 * Math.sin((TAU * t) / 4)} 250 0)`);
    gauge.current!.setAttribute("y", String(y));
  });

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden rounded-full">
      <svg viewBox="0 0 600 600" className="size-full">
        <rect width={600} height={600} fill="#DCE1CF" />
        <g ref={boat} transform={`translate(0 ${HIGH})`}>
          <image href="/figma/tide-boat.webp" x={28} y={-97} width={425} height={108} />
        </g>
        <path ref={water} d={SWELL} fill="#7A6741" transform={`translate(0 ${HIGH})`} />
        <rect x={470} y={0} width={56} height={600} fill="#F1EEDB" />
        <rect ref={gauge} x={470} y={HIGH} width={16} height={600} fill="#FF6417" />
        <path d="M486 12V600" stroke="#23281A" strokeWidth={20} strokeDasharray="7 17" transform="translate(10 0)" />
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- Resibo */

// The invoice at 440 wide, and the fields the scan boxes on it, top to bottom: x, y, w, h.
const SHEET = { x: 80, y: 96, w: 440, h: 483 };
const FIELDS = [
  [104, 122, 184, 54], [360, 210, 134, 25], [108, 281, 384, 25], [108, 307, 384, 25], [108, 333, 384, 25], [396, 445, 100, 28],
];
const PASS = 3.2; // seconds for the line to cross the sheet

function Resibo() {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<SVGGElement>(null);
  const boxes = useRef<SVGGElement>(null);

  useLoop(root, (t) => {
    // 8 s: everything read, the boxes clear, the line passes and finds them again, hold.
    const ph = t % 8;
    const scan = clamp01((ph - 2.6) / PASS);
    const y = SHEET.y + scan * SHEET.h;
    line.current!.setAttribute("transform", `translate(0 ${y})`);
    line.current!.style.opacity = scan > 0 && scan < 1 ? "1" : "0";
    [...boxes.current!.children].forEach((b, i) => {
      const found = clamp01((y - FIELDS[i][1] - FIELDS[i][3]) / 18);
      (b as SVGElement).style.opacity = String(ph < 2.6 ? clamp01((2.4 - ph) / 0.5) : found);
    });
  });

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden rounded-full">
      <svg viewBox="0 0 600 600" className="size-full">
        <rect width={600} height={600} fill="#35D38B" />
        <image href="/figma/resibo-sheet.webp" x={SHEET.x} y={SHEET.y} width={SHEET.w} height={SHEET.h} />
        <g ref={boxes} fill="#35D38B" fillOpacity={0.35} stroke="#0C8F55" strokeWidth={3}>
          {FIELDS.map(([x, y, w, h]) => (
            <rect key={y} x={x} y={y} width={w} height={h} rx={4} />
          ))}
        </g>
        <g ref={line} opacity={0} fill="#0C8F55">
          <rect x={SHEET.x} y={-60} width={SHEET.w} height={60} fill="#35D38B" fillOpacity={0.35} />
          <rect x={SHEET.x - 14} y={-2} width={SHEET.w + 28} height={5} />
        </g>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- Delete a File */

const CELL = 108; // the photo's twelve squares, four by three
const LOST = [1, 2, 6, 7, 11, 0, 3, 4, 5, 8, 9, 10]; // the order in which the site's own drive loses them
const FIRST = 5; // the first save takes five

function DeleteAFile() {
  const root = useRef<HTMLDivElement>(null);
  const taken = useRef<SVGGElement>(null);

  useLoop(root, (t) => {
    // 16 s, starting with five squares overwritten: hold, lose the other seven, then get all twelve back in the same order.
    const ph = t % 16;
    const lost = ph < 9 ? FIRST + Math.max(0, ph - 2) / 0.7 : 12;
    const back = ph < 9 ? 0 : (ph - 9) / 0.25;
    const again = ph < 13.5 ? 0 : (ph - 13.5) / 0.4;
    LOST.forEach((i, n) => {
      (taken.current!.children[i] as SVGElement).style.opacity = String(Math.max(clamp01((lost - n) * 3) - clamp01((back - n) * 3), clamp01((again - n) * 3) * (n < FIRST ? 1 : 0)));
    });
  });

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden rounded-full">
      <svg viewBox="0 0 600 600" className="size-full">
        <rect width={600} height={600} fill="#1D3FD0" />
        <g transform="translate(84 138)">
          <image href="/figma/delete-coast.webp" width={CELL * 4} height={CELL * 3} />
          <g ref={taken}>
            {LOST.map((_, i) => {
              const [x, y] = [(i % 4) * CELL, Math.floor(i / 4) * CELL];
              return (
                <svg key={i} x={x} y={y} width={CELL} height={CELL} viewBox={`${x} ${y} ${CELL} ${CELL}`} style={{ opacity: LOST.indexOf(i) < FIRST ? 1 : 0 }}>
                  <image href="/figma/delete-strawberries.webp" width={CELL * 4} height={CELL * 3} />
                </svg>
              );
            })}
          </g>
          <path d={`M0 0H${CELL * 4}V${CELL * 3}H0ZM${CELL} 0v${CELL * 3}m${CELL} 0V0m${CELL} 0v${CELL * 3}M0 ${CELL}h${CELL * 4}M0 ${CELL * 2}h${CELL * 4}`} stroke="#FFCF24" strokeWidth={8} fill="none" />
        </g>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- */

const art: Record<string, () => ReactNode> = {
  brevity: () => <Image src="/figma/circle-brevity.png" alt="" fill sizes="600px" />, // stays still
  "shader-studio": () => <ShaderStudio />,
  "traffic-jam": () => <TrafficJam />,
  "air-theremin": () => <AirTheremin />,
  "ai-search": () => <AiSearch />,
  splice: () => <Splice />,
  koigiri: () => <Koigiri />,
  plum: () => <Plum />,
  "second-tide": () => <SecondTide />,
  resibo: () => <Resibo />,
  "delete-a-file": () => <DeleteAFile />,
};

/** The project's circle art, looping slowly (Brevity stays still). Size it with the wrapper's style. */
export function ProjectCircle({ slug, style, className, paused = false }: { slug: string; style?: CSSProperties; className?: string; paused?: boolean }) {
  const Art = art[slug];
  return (
    <div className={`relative aspect-square ${className ?? ""}`} style={style} aria-hidden>
      <LoopPaused value={paused}>
        <Art key={slug} />
      </LoopPaused>
    </div>
  );
}
