"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { contactEmail } from "@/data/projects";
import { at, u } from "@/lib/stage";

// Positions from Figma "Footer VX" (114:38): a 37 px dot on the line, its label 12 px above or below.
const BOX = 241;
const DOT = 37;
const GAP = 12;
const LABEL = 60;
const COPIED_MS = 1800;

type Item = { name: string; x: number; above: boolean; color: string };
const EMAIL: Item = { name: "E-Mail", x: 846, above: true, color: "#ff6a13" };
const LINKS: (Item & { href: string })[] = [
  { name: "LinkedIn", x: 1027, above: false, color: "#2f4bd8", href: "https://www.linkedin.com/in/marione-galman/" },
  { name: "GitHub", x: 1213, above: true, color: "#17715a", href: "https://github.com/marnggo" },
];

/** A dot on the line with its label; on hover or focus the dot swells and ripples in the item's colour. */
function Node({ item, label, burst }: { item: Item; label: ReactNode; burst?: number }) {
  const dot = (
    <span data-dot className="relative block" style={{ width: u(DOT), height: u(DOT) }}>
      {/* A ring that keeps rippling out while hovered, and once more on each copy. */}
      <span
        key={burst}
        className={`absolute inset-0 rounded-full border-2 opacity-0 group-hover:animate-[ripple_1.2s_var(--ease-arrive)_infinite] group-focus-visible:animate-[ripple_1.2s_var(--ease-arrive)_infinite] motion-reduce:hidden ${burst ? "animate-[ripple_0.9s_var(--ease-arrive)]" : ""}`}
        style={{ borderColor: item.color }}
      />
      <span
        className="absolute inset-0 rounded-full bg-black transition-[scale,background-color] duration-500 ease-arrive group-hover:scale-[1.6] group-hover:bg-(--c) group-focus-visible:scale-[1.6] group-focus-visible:bg-(--c) motion-reduce:transition-none"
      />
    </span>
  );
  const text = (
    <span
      className={`block h-(--lh) font-outfit text-[length:var(--fs)] leading-[1.26] font-bold whitespace-nowrap transition-[translate,color] duration-500 ease-arrive group-hover:text-(--c) group-focus-visible:text-(--c) motion-reduce:transition-none ${
        // the label steps away from the line as the dot swells
        item.above ? "group-hover:-translate-y-(--nudge) group-focus-visible:-translate-y-(--nudge)" : "group-hover:translate-y-(--nudge) group-focus-visible:translate-y-(--nudge)"
      }`}
    >
      {label}
    </span>
  );
  return (
    <span className="flex flex-col items-center" style={{ gap: u(GAP) }}>
      {item.above ? text : dot}
      {item.above ? dot : text}
    </span>
  );
}

const place = (item: Item, line: number): CSSProperties => ({
  ...at({ lr: item.x, cy: item.above ? line - DOT / 2 - GAP - LABEL : line - DOT / 2, w: BOX }),
  ["--c" as string]: item.color,
  ["--fs" as string]: u(48),
  ["--lh" as string]: u(LABEL),
  ["--nudge" as string]: u(8),
});

/** Footer contacts on the horizon at `line` (Figma px): LinkedIn and GitHub open in a new tab; E-Mail copies the address and says so. */
export function ContactLinks({ line }: { line: number }) {
  const [copied, setCopied] = useState(0); // bumps on each copy; 0 = resting
  const [showing, setShowing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    // shortcut: no address yet, so this only plays the animation; set contactEmail in data/projects.ts.
    if (contactEmail) {
      try {
        await navigator.clipboard.writeText(contactEmail);
      } catch {
        return; // clipboard blocked: say nothing rather than claim a copy
      }
    }
    setCopied((n) => n + 1);
    setShowing(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShowing(false), COPIED_MS);
  };

  // "E-Mail" sinks into the line as "Copied to clipboard" rises out of it, then they swap back.
  const roll = "block transition-[translate] duration-500 ease-arrive motion-reduce:transition-none";
  const emailLabel = (
    <span className="relative block overflow-x-visible overflow-y-clip" style={{ height: "var(--lh)" }}>
      <span className={roll} style={{ translate: showing ? "0 100%" : "0 0" }}>
        E-Mail
      </span>
      <span className={`${roll} absolute top-0 left-1/2 text-(--c)`} style={{ translate: showing ? "-50% 0" : "-50% 100%" }} aria-hidden>
        Copied to clipboard
      </span>
    </span>
  );

  return (
    <>
      <button type="button" data-cursor="copy" onClick={copy} className="ph-link ph-link-1 ph-up group flex cursor-pointer justify-center outline-none" style={place(EMAIL, line)} aria-label="Copy e-mail address">
        <Node item={EMAIL} label={emailLabel} burst={copied} />
      </button>
      {LINKS.map((l, i) => (
        <a key={l.name} data-cursor="visit" href={l.href} target="_blank" rel="noopener noreferrer" className={`ph-link ph-link-${i + 2} ${l.above ? "ph-up" : "ph-down"} group flex justify-center outline-none`} style={place(l, line)}>
          <Node item={l} label={l.name} />
        </a>
      ))}
      <p className="sr-only" aria-live="polite">
        {showing ? "Copied to clipboard" : ""}
      </p>
    </>
  );
}
