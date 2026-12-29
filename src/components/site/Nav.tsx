"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ProjectCircle } from "@/components/ProjectCircle";
import { Switch } from "@/components/site/Switch";
import { TLink } from "@/components/site/Transition";
import { contactEmail, projects } from "@/data/projects";
import { LINKS, reduced, useManilaTime, v } from "@/lib/site";

gsap.registerPlugin(useGSAP);

type Page = "work" | "about" | "contact";

/** One word that can rise out of its own line: pages animate every [data-rise] in their scope. */
const Rise = ({ children }: { children: React.ReactNode }) => (
  <span className="mask">
    <span data-rise>{children}</span>
  </span>
);

/**
 * The bar from the Final screens: the wordmark left, Work and About at the centre line, Manila's time,
 * Contact right. It stays on screen and gains a white ground once the page scrolls under it.
 * On a phone it is the wordmark and a Menu button that opens frame 13's sheet.
 */
export function Nav({ current, giant = false, cross }: { current: Page; giant?: boolean; cross?: (from: Element) => boolean }) {
  const time = useManilaTime();
  const automation = usePathname().startsWith("/automation");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const on = () => setScrolled(scrollY > 8);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", key);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  // The sheet drops from the top edge, its words rise one after another and the discs roll in.
  useGSAP(
    () => {
      const q = gsap.utils.selector(sheet);
      tl.current = gsap
        .timeline({ paused: true, defaults: { ease: "expo.out" } })
        .set(sheet.current, { autoAlpha: 1 })
        .fromTo(sheet.current, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "expo.inOut" })
        .from(q("[data-big]"), { yPercent: 110, duration: 1, stagger: 0.07 }, 0.35)
        .from(q("[data-rule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.1, ease: "expo.inOut" }, 0.4)
        .from(q("[data-small]"), { yPercent: 110, duration: 0.8, stagger: 0.05 }, 0.55);
    },
    { scope: sheet },
  );
  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (reduced()) t.progress(open ? 1 : 0).pause();
    else if (open) {
      t.timeScale(1).play();
      // The discs only exist while the sheet is open (each one is a live loop).
      gsap.from(sheet.current!.querySelectorAll("a[data-dot]"), { scale: 0, rotate: -120, duration: 1, stagger: 0.05, delay: 0.55, ease: "back.out(1.6)" });
    }
    else if (t.progress() > 0) t.timeScale(1.8).reverse();
  }, [open]);

  const tone = (p: Page) => (p === current ? "font-bold" : "t-grey hover:text-current");

  return (
    <>
      <header className={`fixed inset-x-0 top-0 t-small ${open ? "z-[50] text-black" : "z-40"}`} style={{ height: "max(56px, calc(var(--v) * 64))" }}>
        <div aria-hidden className={`absolute inset-0 bg-white transition-opacity duration-500 ${scrolled && !open ? "opacity-100" : "opacity-0"}`} />
        {/* Desktop */}
        <nav aria-label="Main" className="relative h-full max-md:hidden">
          {!giant && (
            <TLink href="/" label="Work" className="absolute font-bold leading-none" style={{ left: v(20), top: v(18), fontSize: "max(20px, calc(var(--v) * 24))" }}>
              <Rise>marn</Rise>
            </TLink>
          )}
          <span className="absolute flex" style={{ left: `calc(50% + ${v(40)})`, top: v(24), gap: v(6) }}>
            <TLink href="/" label="Work" aria-current={current === "work" ? "page" : undefined} className={`u-draw ${tone("work")}`}>
              <Rise>Work</Rise>
            </TLink>
            <TLink href="/about" label="About" aria-current={current === "about" ? "page" : undefined} className={`u-draw ${tone("about")}`}>
              <Rise>About</Rise>
            </TLink>
          </span>
          <span className="absolute tabular-nums" style={{ left: `calc(50% + ${v(290)})`, top: v(24) }}>
            <Rise>Manila {time}</Rise>
          </span>
          <TLink href="/contact" label="Contact" aria-current={current === "contact" ? "page" : undefined} className="u-draw absolute font-bold" style={{ right: v(20), top: v(24) }}>
            <Rise>Contact</Rise>
          </TLink>
        </nav>
        {/* Phone */}
        <div className="relative z-[46] h-full md:hidden">
          {(!giant || open) && (
            <TLink href="/" label="Work" className="absolute font-bold leading-none" style={{ left: 16, top: 18, fontSize: 22 }} onClick={() => setOpen(false)}>
              <Rise>marn</Rise>
            </TLink>
          )}
          <button type="button" aria-expanded={open} aria-controls="menu-sheet" onClick={() => setOpen((o) => !o)} className="absolute font-bold" style={{ right: 6, top: 8, padding: "12px 10px", fontSize: 15 }}>
            <Rise>{open ? "Close" : "Menu"}</Rise>
          </button>
        </div>
      </header>

      <div id="menu-sheet" ref={sheet} className="invisible fixed inset-0 z-[45] flex flex-col bg-white text-black [--grey:#a3a3a3] md:hidden" style={{ padding: "112px 16px 24px" }} aria-hidden={!open} inert={!open}>
        <nav aria-label="Menu" className="flex flex-col">
          {(
            [
              ["/", "Work"],
              ["/about", "About"],
              ["/contact", "Contact"],
            ] as const
          ).map(([href, label]) => (
            <TLink key={href} href={href} label={label} onClick={() => setOpen(false)} className="font-bold leading-[1.15] tracking-[-0.04em]" style={{ fontSize: 64 }}>
              <span className="mask">
                <span data-big>{label}</span>
              </span>
            </TLink>
          ))}
        </nav>
        <div data-rule className="h-px bg-black" style={{ marginTop: 32 }} />
        <a href={`mailto:${contactEmail}`} className="mt-4 font-bold" style={{ fontSize: 18 }}>
          <span className="mask">
            <span data-small>{contactEmail}</span>
          </span>
        </a>
        {LINKS.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="mt-2" style={{ fontSize: 16 }}>
            <span className="mask">
              <span data-small>{l.label}</span>
            </span>
          </a>
        ))}
        <div className="mt-auto flex max-w-[272px] flex-wrap gap-2">
          {open && projects.map((p) => (
            <TLink key={p.slug} href={`/work/${p.slug}`} label={p.title} aria-label={p.title} onClick={() => setOpen(false)} data-dot className="block size-12 overflow-hidden rounded-full">
              <ProjectCircle slug={p.slug} className="size-full" />
            </TLink>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between" style={{ fontSize: 14 }}>
          <Switch on={automation} cross={cross} onNavigate={() => setOpen(false)} />
          <p className="t-grey tabular-nums">Manila {time}</p>
        </div>
      </div>
    </>
  );
}
