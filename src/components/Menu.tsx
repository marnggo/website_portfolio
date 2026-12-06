"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { scrollToId } from "@/lib/scrollTarget";
import { u } from "@/lib/stage";
import { ARRIVE, TRAVEL } from "@/lib/ease";
import { introDone } from "@/lib/intro";

gsap.registerPlugin(useGSAP);

let nudged = false; // module state: coming back from a project does not bump it again

const items = [
  { n: "01", label: "About", mark: "/", href: "/#skills", bg: "#2c2c2c", ink: "#fff" },
  { n: "02", label: "Work", mark: "*", href: "/#work", bg: "#565656", ink: "#fff" },
  // Dark ink on the light grey: white on #aaa is too faint to read.
  { n: "03", label: "Contact", mark: "_", href: "/#contact", bg: "#aaaaaa", ink: "#000" },
];
const SENTENCE = [
  { label: "Work", href: "/#work" },
  { label: "Skills", href: "/#skills" },
  { label: "Contact", href: "/#contact" },
];
const W = 440; // open panel width, Figma px
const HEAD = 38.536; // closed box height
const HEAD_OPEN = 58;
const ROW = 96;
// Closed box (79.339 wide, 25 from the edge) as a transform of the open header (W wide, 20.14 from the edge).
const CLOSED = { scaleX: 79.339 / W, scaleY: HEAD / HEAD_OPEN, xPercent: (-(25 - 20.14) / W) * 100 };

/** The black "Menu ;" box, fixed top right on every screen. Opens the Menu frame (68:138) over the page. */
export function Menu({ top = 25 }: { top?: number }) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const first = useRef(true);
  const pathname = usePathname();
  // A one-time hop once the loader has gone, so the menu reads as pressable. Once per page load, not per mount.
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (nudged) return;
    let t: ReturnType<typeof setTimeout>;
    introDone.then(() => {
      t = setTimeout(() => {
        nudged = true;
        setNudge(true);
      }, 700);
    });
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => !nav.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // On the home page, scroll there ourselves: the sections inside pans are not where the browser thinks.
  const go = (e: MouseEvent, href: string) => {
    setOpen(false);
    if (pathname !== "/") return;
    e.preventDefault();
    history.pushState(null, "", href);
    scrollToId(href.slice(2));
  };

  useGSAP(
    () => {
      if (first.current) return void (first.current = false);
      const d = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
      const rows = gsap.utils.toArray<HTMLElement>("li", list.current);
      gsap.killTweensOf(["[data-menu-bg]", ...rows]);
      if (open) {
        list.current!.hidden = false;
        gsap
          .timeline()
          .to("[data-menu-bg]", { scaleX: 1, scaleY: 1, x: 0, xPercent: 0, duration: 0.4 * d, ease: ARRIVE })
          .fromTo(
            rows,
            { yPercent: -100, autoAlpha: 0, clipPath: "inset(0 0 100% 0)" },
            { yPercent: 0, autoAlpha: 1, clipPath: "inset(0 0 0% 0)", duration: 0.5 * d, stagger: 0.07 * d, ease: ARRIVE },
            0.1 * d,
          )
          .fromTo("[data-menu-label]", { xPercent: 30 }, { xPercent: 0, duration: 0.6 * d, stagger: 0.07 * d, ease: ARRIVE }, 0.15 * d);
      } else {
        gsap
          .timeline({ onComplete: () => void (list.current!.hidden = true) })
          .to(rows, { yPercent: -100, autoAlpha: 0, duration: 0.2 * d, stagger: { each: 0.04 * d, from: "end" }, ease: TRAVEL })
          .to("[data-menu-bg]", { ...CLOSED, duration: 0.25 * d, ease: TRAVEL }, ">-0.05");
        if (!d) list.current!.hidden = true; // a zero-length timeline never calls onComplete
      }
    },
    { scope: nav, dependencies: [open] },
  );


  return (
    <>
    {/* From tablet up the menu is a sentence; difference blending keeps it legible on white and on project colours. */}
    <nav
      aria-label="Main"
      className={`fixed z-50 hidden font-inter leading-[1.4] text-white mix-blend-difference md:block ${nudge ? "menu-nudge" : ""}`}
      style={{ top: u(32), right: u(40), fontSize: u(20) }}
    >
      {SENTENCE.map((it, i) => (
        <span key={it.href}>
          <Link href={it.href} onClick={(e) => go(e, it.href)} className="nav-word" style={{ ["--i" as string]: i }}>
            {it.label}
          </Link>
          {i < SENTENCE.length - 1 ? ", " : ""}
        </span>
      ))}
    </nav>
    <nav
      ref={nav}
      aria-label="Main"
      className={`pointer-events-none fixed z-50 font-inter text-white md:hidden`}
      // Phone only: one Figma px of this panel is 0.832 phone px, so the 440-wide panel spans a 390 screen less its margins.
      style={{ ["--u" as string]: "calc(var(--m) * 0.832)", top: u(top), right: u(20.14), width: u(W) }}
    >
      <div
        data-menu-bg
        aria-hidden
        className="absolute inset-x-0 top-0 origin-top-right bg-black"
        style={{ height: u(HEAD_OPEN), transform: `translateX(${CLOSED.xPercent}%) scale(${CLOSED.scaleX}, ${CLOSED.scaleY})` }}
      />
      {/* The label keeps its place: 10.14 + 25 closed, 15 + 20.14 open. */}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="menu-list"
        onClick={() => setOpen((o) => !o)}
        className={`pointer-events-auto relative ml-auto block text-right font-bold ${nudge && !open ? "menu-nudge-box" : ""} transition-[height,font-size] duration-300 ease-arrive focus-visible:outline-black motion-reduce:transition-none`}
        style={{
          width: open ? u(W) : u(79.339),
          marginRight: open ? 0 : u(4.86),
          paddingRight: open ? u(15) : u(10.14),
          height: open ? u(HEAD_OPEN) : u(HEAD),
          fontSize: open ? u(22) : u(17.715),
        }}
      >
        Menu <span className="text-muted">;</span>
      </button>
      <ul id="menu-list" ref={list} hidden className="pointer-events-auto relative overflow-hidden">
        {items.map((it) => (
          <li key={it.n} style={{ background: it.bg, color: it.ink }}>
            <Link
              href={it.href}
              onClick={(e) => go(e, it.href)}
              className="group flex items-start justify-between"
              style={{ height: u(ROW), paddingLeft: u(15), paddingRight: u(15), paddingTop: u(12) }}
            >
              <span aria-hidden className="font-bold" style={{ fontSize: u(17.715) }}>
                {it.n}
              </span>
              <span data-menu-label className="block self-end font-outfit font-black leading-[1.1]" style={{ fontSize: u(56), paddingBottom: u(8) }}>
                <span className="inline-block transition-transform duration-500 ease-arrive group-hover:-translate-x-[0.25em] group-focus-visible:-translate-x-[0.25em]">
                  {it.label}
                </span>{" "}
                <span className="inline-block opacity-50 transition-[rotate,opacity] duration-500 ease-arrive group-hover:rotate-90 group-hover:opacity-100">
                  {it.mark}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
    </>
  );
}
