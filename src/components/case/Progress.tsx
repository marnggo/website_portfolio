"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef, useState } from "react";
import { scrollToY } from "@/lib/scrollTarget";
import { reduced } from "@/lib/site";

/** The case study's parts, in the order they scroll by. All but the first are the sections marked data-part. */
const PARTS = ["Overview", "Hypothesis", "The site", "Decisions", "Measuring it", "What I learned"];

const topOf = (el: Element) => el.getBoundingClientRect().top + scrollY;
const pinned = () => ScrollTrigger.getById("case-pin");

/** Where each part begins, and where the last one ends. A part begins when its top reaches the middle of the screen. */
function bounds() {
  const starts = [...document.querySelectorAll("[data-part]")].map((el) => topOf(el) - innerHeight / 2);
  const pin = pinned();
  if (pin) starts[0] = pin.start + (pin.end - pin.start) * 0.217; // the hypothesis is a scene in the pinned screen: it begins once the colour has reached the foot
  const end = topOf(document.querySelector("[data-next]")!) - innerHeight / 2;
  return [0, ...starts, Math.min(end, document.documentElement.scrollHeight - innerHeight)];
}

/** Scroll to a part. The hypothesis plays on the way and stops where it can be read. */
export function goToPart(i: number) {
  const pin = pinned();
  const y = i === 0 ? 0 : i === 1 && pin ? pin.start + (pin.end - pin.start) * 0.92 : Math.min(topOf(document.querySelectorAll("[data-part]")[i - 1]), bounds()[i + 1] - 1); // a short part must not land you in the next one
  if (reduced()) window.scrollTo(0, y);
  else scrollToY(y, { duration: Math.min(3, Math.max(1.2, Math.abs(y - scrollY) / innerHeight)) });
}

export const Down = () => (
  <svg viewBox="0 0 10 14" aria-hidden className="nudge-down h-[0.8em] w-auto shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <path d="M5 0v13M1 9l4 4 4-4" />
  </svg>
);

/**
 * The row at the foot of a case study: its parts, set like the home page's view switch, with a line that draws
 * under the current one as you move through it. A phone has room for the current part only.
 */
export function Progress({ phone }: { phone: boolean }) {
  const [now, setNow] = useState(0);
  const [ground, setGround] = useState(false);
  const [tint, setTint] = useState(false);
  const line = useRef<HTMLSpanElement>(null);

  // A layout effect: the page being left has to stop listening before the next one builds and refreshes ScrollTrigger.
  useLayoutEffect(() => {
    const update = () => {
      const b = bounds();
      const i = Math.max(0, b.slice(0, -1).findLastIndex((start) => scrollY >= start));
      setNow(i);
      setGround(i > 0 || (!pinned() && scrollY > 8)); // the pinned first screen has nothing to hide under the row
      setTint(i > 0 && b[3] + innerHeight / 2 - scrollY > innerHeight - 24); // until the white decisions slide in under the row
      line.current!.style.scale = `${Math.min(1, Math.max(0, (scrollY - b[i]) / Math.max(1, b[i + 1] - b[i])))} 1`;
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    ScrollTrigger.addEventListener("refresh", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      ScrollTrigger.removeEventListener("refresh", update);
    };
  }, [phone, now]); // the line moves to another word with `now`, so it is measured again

  const name = (i: number) => (
    <span className="relative">
      {PARTS[i]}
      {i === now && <span ref={line} aria-hidden className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-current" />}
    </span>
  );

  return (
    <nav data-bar aria-label="Parts of this case study" className="case-bar t-small" data-ground={phone || ground || undefined} data-tint={tint || undefined}>
      {phone ? (
        <div className="flex h-full items-center justify-between px-4">
          <b>{name(now)}</b>
          {now === 0 ? (
            <button type="button" onClick={() => goToPart(1)} className="-mr-4 flex h-full items-center gap-2 px-4 font-bold">
              Scroll <Down />
            </button>
          ) : (
            <span className="t-grey">
              {now + 1} of {PARTS.length}
            </span>
          )}
        </div>
      ) : (
        <ol className="absolute flex" style={{ left: "calc(var(--v) * 20)", bottom: "calc(var(--v) * 16)" }}>
          {PARTS.map((part, i) => (
            <li key={part}>
              <button type="button" aria-current={i === now ? "step" : undefined} onClick={() => goToPart(i)} className={`transition-colors duration-300 ${i === now ? "font-bold" : "t-grey hover:text-current"}`} style={{ padding: "4px 10px 4px 0" }}>
                {name(i)}
              </button>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}
