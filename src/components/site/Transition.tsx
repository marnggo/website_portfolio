"use client";

import gsap from "gsap";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { ProjectCircle } from "@/components/ProjectCircle";
import { getLenis } from "@/lib/scrollTarget";
import { caseDiscRect, reduced } from "@/lib/site";

/**
 * Page changes, told with the site's one shape. A link wipes the page shut with a black circle from the
 * pointer, names where it is going, then opens a hole from the middle onto the new page. A project opens by
 * flying its own disc from wherever it sits into the case study's big disc, so the two pages share one object.
 */

type Job =
  | { kind: "wipe"; href: string; x: number; y: number; label: string }
  | { kind: "fly"; href: string; slug: string; from: { x: number; y: number; s: number }; grey: boolean };

let run: ((j: Job) => void) | null = null;
let covering = false;
let flown: string | null = null; // the slug whose disc just landed on its case study
const waiting: (() => void)[] = [];

/** Calls cb once the page is uncovered: at once when no transition is running. Returns a cancel. */
export function onReveal(cb: () => void) {
  if (!covering) {
    cb();
    return () => {};
  }
  waiting.push(cb);
  return () => {
    const i = waiting.indexOf(cb);
    if (i >= 0) waiting.splice(i, 1);
  };
}
/** True while a transition covers the page (the new page should hold its entrance). */
export const isCovering = () => covering;
/** True for the case study whose disc flew in (until the next transition), so it does not play its own entrance for the disc. */
export const takeFlown = (slug: string) => flown === slug;

/** Starts a transition; false when it cannot run (reduced motion, already busy) and the link should just go. */
export function transition(j: Job) {
  if (!run || covering || reduced()) return false;
  run(j);
  return true;
}

const plain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
let last = { x: 0, y: 0 };

/** A Link that wipes to its page. `label` is the word shown while the page is covered. */
export function TLink({ label, onClick, ...props }: ComponentProps<typeof Link> & { label?: string }) {
  const href = String(props.href);
  return (
    <Link
      {...props}
      onClick={(e) => {
        if (plain(e)) last = { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 };
        onClick?.(e);
      }}
      onNavigate={(e) => {
        if (transition({ kind: "wipe", href, x: last.x, y: last.y, label: label ?? "" })) e.preventDefault();
      }}
    />
  );
}

const same = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/[#?].*$/, "").replace(/\/$/, "");
const BASE = 400; // the flying disc's box, px; it moves by transform only

export function Transition() {
  const router = useRouter();
  const pathname = usePathname();
  const [job, setJob] = useState<Job | null>(null);
  const shade = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const arrived = useRef<(() => void) | null>(null);
  const path = useRef(pathname);

  useEffect(() => {
    run = (j) => {
      covering = true;
      // Set before the route changes: the case study builds its entrance as soon as it mounts.
      flown = j.kind === "fly" ? j.slug : null;
      setJob(j);
    };
    return () => void (run = null);
  }, []);

  // The new route has rendered: whoever is waiting on it goes on.
  useEffect(() => {
    if (path.current === pathname) return;
    path.current = pathname;
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    arrived.current?.();
  }, [pathname]);

  useEffect(() => {
    if (!job) return;
    const done = () => {
      covering = false;
      waiting.splice(0).forEach((cb) => cb());
    };
    const routed = new Promise<void>((res) => {
      arrived.current = () => {
        arrived.current = null;
        // Two frames: the new page's layout effects have set its first state.
        requestAnimationFrame(() => requestAnimationFrame(() => res()));
      };
    });
    const go = () => {
      if (same(path.current, job.href)) arrived.current?.();
      else router.push(job.href, { scroll: false });
    };
    const html = document.documentElement;

    if (job.kind === "wipe") {
      const el = shade.current!;
      const R = Math.hypot(Math.max(job.x, innerWidth - job.x), Math.max(job.y, innerHeight - job.y));
      const H = Math.hypot(innerWidth, innerHeight) / 2;
      gsap.set(el, { "--r": "0px", "--h": "-1px", "--x": `${job.x}px`, "--y": `${job.y}px`, autoAlpha: 1 });
      gsap.set(word.current, { yPercent: 110 });
      const tl = gsap.timeline();
      tl.to(el, { "--r": `${R}px`, duration: 0.8, ease: "expo.inOut" })
        .to(word.current, { yPercent: 0, duration: 0.6, ease: "expo.out" }, 0.45)
        .add(go, 0.8);
      routed.then(() => {
        const t = Math.max(0, 1.1 - tl.time()); // the word is read before it goes
        gsap
          .timeline({ onComplete: () => setJob(null) })
          .to(word.current, { yPercent: -110, duration: 0.45, ease: "expo.in" }, t)
          .set(el, { "--x": "50%", "--y": "50%" }, t)
          .add(done, t + 0.2)
          .to(el, { "--h": `${H}px`, duration: 0.95, ease: "expo.inOut" }, t + 0.2)
          .set(el, { autoAlpha: 0 });
      });
      return () => void tl.kill();
    }

    // Fly: the old page dissolves to white under the disc while it travels to the case study's place.
    const d = disc.current!;
    const to = caseDiscRect();
    html.style.overflow = "hidden";
    gsap.set(back.current, { autoAlpha: 0 });
    gsap.set(d, { x: job.from.x, y: job.from.y, scale: job.from.s / BASE });
    gsap.set(d.firstElementChild, { rotate: 0 });
    d.dataset.grey = job.grey ? "1" : "0";
    const tl = gsap.timeline();
    tl.to(back.current, { autoAlpha: 1, duration: 0.55, ease: "power2.inOut" }, 0)
      .add(() => void (d.dataset.grey = "0"), 0.1)
      .to(d, { x: to.x, y: to.y, scale: to.s / BASE, duration: 1.15, ease: "expo.inOut" }, 0)
      .to(d.firstElementChild, { rotate: 360, duration: 1.15, ease: "expo.inOut" }, 0)
      .add(go, 0.35);
    Promise.all([routed, new Promise<void>((r) => tl.eventCallback("onComplete", () => r()))]).then(() => {
      html.style.overflow = "";
      done();
      // The case study's own disc sits under this one now: drop the white, then fade the copy off it over a
      // few frames, so a disc whose art takes a frame to paint never shows a gap.
      gsap.set(back.current, { autoAlpha: 0 });
      gsap.to(d, { autoAlpha: 0, duration: 0.35, delay: 0.1, ease: "power1.out", onComplete: () => setJob(null) });
    });
    return () => {
      tl.kill();
      html.style.overflow = "";
    };
  }, [job, router]);

  if (!job) return null;
  if (job.kind === "wipe")
    return (
      <div
        ref={shade}
        aria-hidden
        className="pointer-events-auto fixed inset-0 z-[70] grid place-items-center bg-black text-white invisible"
        style={{
          clipPath: "circle(var(--r) at var(--x) var(--y))",
          WebkitMask: "radial-gradient(circle at 50% 50%, transparent var(--h), #000 calc(var(--h) + 1px))",
          mask: "radial-gradient(circle at 50% 50%, transparent var(--h), #000 calc(var(--h) + 1px))",
        }}
      >
        <span className="mask font-bold leading-none tracking-[-0.04em]" style={{ fontSize: "max(44px, calc(var(--v) * 96))" }}>
          <span ref={word}>{job.label}</span>
        </span>
      </div>
    );
  return (
    <div aria-hidden className="pointer-events-auto fixed inset-0 z-[70]">
      <div ref={back} className="absolute inset-0 bg-white" />
      <div ref={disc} className="disc" style={{ width: BASE, height: BASE }}>
        <div className="size-full overflow-hidden rounded-full">
          <ProjectCircle slug={job.slug} className="size-full" />
        </div>
      </div>
    </div>
  );
}
