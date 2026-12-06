"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { letters, useGlyphField } from "@/components/FooterType";
import type { CloseUp } from "@/data/projects";
import { ARRIVE, TRAVEL } from "@/lib/ease";
import { u } from "@/lib/stage";

const fineMouse = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The detail title: letters lift towards the mouse anywhere in the header; a click makes them jump in a wave. */
export function DetailTitle({ name, size }: { name: string; size: number }) {
  const root = useRef<HTMLHeadingElement>(null);
  useGlyphField(root, "lift", (_, glyphs) =>
    gsap
      .timeline()
      .to(glyphs, { y: (_i, g: HTMLElement) => -g.offsetHeight * 0.3, duration: 0.2, ease: ARRIVE, stagger: 0.035 })
      .to(glyphs, { y: 0, duration: 0.9, ease: ARRIVE, stagger: 0.035 }, 0.2),
  );
  return (
    <h2
      ref={root}
      data-cursor="poke"
      aria-label={name}
      className="ph-d-title font-outfit font-black leading-[1.26] whitespace-nowrap select-none"
      style={{ fontSize: u(size) }}
    >
      <span aria-hidden>{letters(name)}</span>
    </h2>
  );
}

/**
 * The letterbox onto the site's home page. The mouse's height over it pans the page through the slit;
 * a click opens the slit to show the whole page, and another closes it.
 */
export function Slit({ src, alt, offset }: { src: string; alt: string; offset: number }) {
  const box = useRef<HTMLButtonElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const yTo = useRef<((v: number) => void) | null>(null);
  const closedH = useRef(0);
  const [open, setOpen] = useState(false);

  // y moves the image from where `offset` puts it (y = 0); the range keeps the slit full.
  const panY = (f: number) => {
    const h = box.current!.offsetHeight;
    const ih = img.current!.offsetHeight;
    return (h - ih) * f - offset * h;
  };

  const move = (e: React.PointerEvent) => {
    if (open || e.pointerType !== "mouse" || reduced()) return;
    const r = box.current!.getBoundingClientRect();
    yTo.current ??= gsap.quickTo(img.current, "y", { duration: 0.9, ease: ARRIVE });
    yTo.current(panY(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))));
  };
  const leave = () => !open && yTo.current?.(0);

  const toggle = () => {
    const el = box.current!;
    const ih = img.current!.offsetHeight;
    const done = () => ScrollTrigger.refresh();
    const dur = reduced() ? 0 : 0.8;
    // While open, top is fixed in px: as a percentage it would follow the slit's height as it grows.
    const topPx = `${offset * (open ? closedH.current : el.offsetHeight)}px`;
    if (!open) {
      closedH.current = el.offsetHeight;
      el.dataset.open = "";
      img.current!.style.top = topPx;
      gsap.fromTo(el, { height: closedH.current }, { height: ih, duration: dur, ease: TRAVEL, onComplete: done });
      gsap.to(img.current, { y: -offset * closedH.current, duration: dur, ease: TRAVEL, overwrite: true });
    } else {
      gsap.to(el, {
        height: closedH.current,
        duration: dur,
        ease: TRAVEL,
        onComplete: () => {
          delete el.dataset.open;
          gsap.set(el, { clearProps: "height" });
          img.current!.style.top = `${offset * 100}%`;
          done();
        },
      });
      gsap.to(img.current, { y: 0, duration: dur, ease: TRAVEL, overwrite: true });
    }
    yTo.current = null; // the tweens above own y now; the next pan makes a fresh quickTo
    setOpen(!open);
  };

  return (
    <button
      ref={box}
      type="button"
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={toggle}
      aria-expanded={open}
      aria-label={open ? `Close the ${alt}` : `Show the whole ${alt}`}
      data-cursor={open ? "close" : "open"}
      className="ph-d-slit relative block w-full cursor-pointer overflow-hidden border-black"
      style={{ marginTop: u(14), borderWidth: u(1.115) }}
    >
      <Image
        ref={img}
        src={src}
        alt={alt}
        width={2880}
        height={1800}
        sizes="100vw"
        quality={90}
        loading="eager"
        className="absolute left-0 w-full max-w-none"
        style={{ top: `${offset * 100}%` }}
        draggable={false}
      />
    </button>
  );
}

const LENS = 190; // px
const ZOOMS = [2.5, 4];

/** A close-up with a loupe: the lens follows the mouse and shows the full-resolution capture; a click zooms further. */
export function CloseUpShot({ c }: { c: CloseUp }) {
  const host = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const zoom = useRef(0);
  const at = useRef({ x: 0, y: 0 });

  const draw = () => {
    const r = host.current!.getBoundingClientRect();
    const z = ZOOMS[zoom.current];
    const { x, y } = at.current;
    const l = lens.current!;
    // left/top, not transform: GSAP owns the lens's transform for its scale.
    l.style.left = `${x - LENS / 2}px`;
    l.style.top = `${y - LENS / 2}px`;
    l.style.backgroundSize = `${r.width * z}px ${r.height * z}px`;
    l.style.backgroundPosition = `${LENS / 2 - x * z}px ${LENS / 2 - y * z}px`;
  };
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !fineMouse()) return;
    const r = host.current!.getBoundingClientRect();
    at.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    draw();
  };
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !fineMouse()) return;
    move(e);
    gsap.fromTo(lens.current, { scale: 0.4 }, { scale: 1, autoAlpha: 1, duration: reduced() ? 0 : 0.45, ease: ARRIVE, overwrite: true });
  };
  const leave = () => gsap.to(lens.current, { scale: 0.4, autoAlpha: 0, duration: reduced() ? 0 : 0.3, ease: ARRIVE, overwrite: true });
  const click = () => {
    if (!fineMouse()) return;
    zoom.current = (zoom.current + 1) % ZOOMS.length;
    draw();
    if (!reduced()) gsap.fromTo(lens.current, { scale: 0.86 }, { scale: 1, duration: 0.5, ease: ARRIVE, overwrite: true });
  };

  return (
    <div
      ref={host}
      data-cursor="zoom"
      className="ph-d-shot relative"
      style={{ width: u(c.w), height: u(c.h), aspectRatio: `${c.w} / ${c.h}` }}
      onPointerEnter={enter}
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={click}
    >
      <Image
        src={c.src}
        alt=""
        width={c.w * 2}
        height={c.h * 2}
        sizes={`${Math.round((c.w / 1440) * 100)}vw`}
        quality={90}
        className="size-full object-cover"
        style={{ borderRadius: u(16) }}
        draggable={false}
      />
      <div
        ref={lens}
        aria-hidden
        className="pointer-events-none invisible absolute rounded-full opacity-0"
        style={{
          width: LENS,
          height: LENS,
          backgroundImage: `url(${c.src})`,
          backgroundRepeat: "no-repeat",
          backgroundColor: "#fff",
          boxShadow: "0 0 0 2px currentColor, 0 18px 40px -12px rgb(0 0 0 / 0.45)",
        }}
      />
    </div>
  );
}

/**
 * A link to the next project. Clicking floods the screen with the next project's colour from the
 * link's dot (or the click point), so the circle view arrives on its own colour.
 */
export function NextLink({ href, color, className, style, children }: { href: string; color: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  const router = useRouter();
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduced()) return;
    e.preventDefault();
    const dot = e.currentTarget.querySelector("[data-next-dot]")?.getBoundingClientRect();
    const x = dot ? dot.left + dot.width / 2 : e.clientX;
    const y = dot ? dot.top + dot.height / 2 : e.clientY;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const flood = document.body.appendChild(document.createElement("div"));
    flood.dataset.flood = "";
    Object.assign(flood.style, { position: "fixed", left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px`, borderRadius: "50%", background: color, zIndex: "60", pointerEvents: "none" });
    gsap.fromTo(flood, { scale: 0 }, { scale: 1, duration: 0.6, ease: "power3.in", onComplete: () => router.push(href) });
  };
  return (
    <Link href={href} onClick={click} className={className} style={style}>
      {children}
    </Link>
  );
}

/** Fades out the flood left by NextLink once the new project page is up. */
export function clearFlood() {
  const f = document.querySelectorAll<HTMLElement>("[data-flood]");
  if (f.length) gsap.to(f, { autoAlpha: 0, duration: 0.5, delay: 0.1, ease: TRAVEL, onComplete: () => f.forEach((el) => el.remove()) });
}
