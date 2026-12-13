"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";
import { Brace } from "@/components/home/Home";
import { Nav } from "@/components/site/Nav";
import { onReveal } from "@/components/site/Transition";
import { contactEmail } from "@/data/projects";
import { useHydrated, usePhone } from "@/lib/phone";
import { LINKS, reduced, useManilaTime, v } from "@/lib/site";

gsap.registerPlugin(useGSAP, SplitText);

/**
 * Frames 09 (desktop) and 15 (phone): the address, set as large as the screen allows, between the site's
 * brackets. On arrival the letters rise from the middle outward and the brackets slam shut from the edges;
 * after that the brackets lean toward the pointer and the letters lift under it.
 */
export function Contact() {
  const root = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const hydrated = useHydrated();
  const time = useManilaTime();

  useGSAP(
    () => {
      if (!hydrated) return;
      const q = gsap.utils.selector(root);
      if (reduced()) return;
      const split = SplitText.create(q("[data-mail]"), { type: "chars", mask: "chars" });
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: "expo.out" } })
        .from(split.chars, { yPercent: 110, duration: 1.3, stagger: { each: 0.035, from: "center" } }, 0)
        .from(q("[data-b='l']"), { x: () => -innerWidth * 0.35, scaleY: 0.3, duration: 1.5, ease: "elastic.out(1, 0.5)" }, 0.25)
        .from(q("[data-b='r']"), { x: () => innerWidth * 0.35, scaleY: 0.3, duration: 1.5, ease: "elastic.out(1, 0.5)" }, 0.25)
        .from(q("[data-b]"), { autoAlpha: 0, duration: 0.3 }, 0.25)
        .from(q("[data-rise]"), { yPercent: 110, duration: 1, stagger: 0.05 }, 0.5)
        .from(q("[data-pill]"), { y: 20, autoAlpha: 0, duration: 1, stagger: 0.07 }, 0.6);
      const cancel = onReveal(() => tl.play());

      // Fine pointers only: the brackets lean in, the letters under the pointer lift.
      if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return () => cancel();
      const lx = gsap.quickTo(q("[data-b='l']"), "x", { duration: 1, ease: "expo.out" });
      const rx = gsap.quickTo(q("[data-b='r']"), "x", { duration: 1, ease: "expo.out" });
      const lifts = split.chars.map((c) => gsap.quickTo(c, "y", { duration: 0.6, ease: "expo.out" }));
      const move = (e: PointerEvent) => {
        if (tl.isActive()) return;
        const dx = (e.clientX - innerWidth / 2) / innerWidth;
        lx(dx * 60 - 10 * Math.abs(dx));
        rx(dx * 60 + 10 * Math.abs(dx));
        split.chars.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          lifts[i](-Math.max(0, 1 - d / (r.height * 1.4)) * r.height * 0.18);
        });
      };
      addEventListener("pointermove", move);
      return () => {
        cancel();
        removeEventListener("pointermove", move);
      };
    },
    { scope: root, dependencies: [hydrated, phone] },
  );

  const links = [{ label: "Email", href: `mailto:${contactEmail}` }, ...LINKS];

  return (
    <div ref={root} className="relative flex h-svh min-h-[560px] flex-col items-center justify-center overflow-hidden bg-white">
      <Nav current="contact" />
      <main className="relative flex flex-col items-center" style={{ width: "100%", padding: phone ? "0 16px" : 0 }}>
        <h1 className="sr-only">Contact</h1>
        <div className="relative flex items-center" style={{ gap: phone ? 0 : v(16), alignSelf: phone ? "flex-start" : undefined }}>
          {!phone && (
            <div data-b="l" style={{ width: v(30), height: v(176) }}>
              <Brace side="l" className="size-full" />
            </div>
          )}
          <a href={`mailto:${contactEmail}`} data-cursor="write" data-mail className="font-bold leading-[1.05] tracking-[-0.045em]" style={{ fontSize: phone ? "min(58px, 14.5vw)" : v(120) }}>
            {phone ? (
              <>
                hello@
                <br />
                marn.works
              </>
            ) : (
              contactEmail
            )}
          </a>
          {!phone && (
            <div data-b="r" style={{ width: v(30), height: v(176) }}>
              <Brace side="r" className="size-full" />
            </div>
          )}
        </div>

        {phone ? (
          <div className="mt-14 flex w-full flex-col gap-3">
            {links.map((l, i) => (
              <a key={l.label} data-pill href={l.href} {...(i ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`pill ${i ? "pill-line" : "pill-solid"}`} style={{ fontSize: 15 }}>
                {l.label}
              </a>
            ))}
          </div>
        ) : (
          <p className="t-small flex font-bold" style={{ gap: v(28), marginTop: v(64) }}>
            {links.map((l, i) => (
              <a key={l.label} href={l.href} {...(i ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="u-draw">
                <span className="mask">
                  <span data-rise>{l.label}</span>
                </span>
              </a>
            ))}
          </p>
        )}
      </main>
      <p className="t-small absolute flex justify-between" style={{ left: phone ? 16 : v(20), right: phone ? 16 : v(20), bottom: phone ? 24 : v(20), fontSize: phone ? 14 : undefined }}>
        <span className="mask t-grey tabular-nums">
          <span data-rise>{phone ? `Manila ${time}` : "Based in the Philippines, working in any time zone"}</span>
        </span>
        <span className="mask">
          <span data-rise>© 2026 marn</span>
        </span>
      </p>
    </div>
  );
}
