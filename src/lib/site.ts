"use client";

import { useEffect, useState } from "react";

/** Figma px in the 1440 x 900 "Final screens" frames -> CSS length, scaled by --v. */
export const v = (n: number) => `calc(var(--v) * ${n})`;
/** The same unit in JS, for geometry the CSS cannot hold (the orbit, the flights between pages). */
export const vPx = () => Math.min(innerWidth / 1440, innerHeight / 900);
/** Phone px (390-wide frames) in JS; matches --m. */
export const mPx = () => Math.min(innerWidth / 390, 1.5);

export const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/marione-galman/" },
  { label: "GitHub", href: "https://github.com/marnggo" },
];

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit" });

let lastTime = ""; // a page opened by a link starts with the time the last one showed

/** Local time in Manila, set after mount (the server's clock would not match) and kept to the minute. */
export function useManilaTime() {
  const [time, setTime] = useState(lastTime);
  useEffect(() => {
    const tick = () => setTime((lastTime = clock.format(new Date())));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/** Where the case study's big disc sits, in viewport px. The flight from the home page lands exactly here. */
export function caseDiscRect() {
  if (innerWidth < 768) {
    const m = mPx();
    const s = 300 * m;
    return { x: (document.documentElement.clientWidth - s) / 2, y: 150 * m, s };
  }
  const k = vPx();
  return { x: document.documentElement.clientWidth / 2 + (820 - 720) * k, y: innerHeight / 2 + (230 - 450) * k, s: 480 * k };
}
