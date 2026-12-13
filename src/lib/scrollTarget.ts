import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import type { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { TRAVEL, travel } from "@/lib/ease";

gsap.registerPlugin(ScrollToPlugin);

/** The pin of each live horizontal pan, by its wrapper. */
export const pans = new WeakMap<Element, ScrollTrigger>();

/** The scroll position that shows el: inside a pan, the point where its panel fills the screen. */
export function scrollTarget(el: Element) {
  const wrap = el.closest("[data-pan='on']");
  const st = wrap && pans.get(wrap);
  if (!wrap || !st) return el.getBoundingClientRect().top + window.scrollY;
  const track = wrap.firstElementChild!;
  const panels = [...track.children];
  const i = panels.findIndex((p) => p.contains(el));
  // One px of scroll pans one px, and the pin may hold past the pan, so measure the pan itself.
  return st.start + ((track.scrollWidth - wrap.clientWidth) * i) / (panels.length - 1);
}

/** The live Lenis instance, when weighted scrolling is on (see SmoothScroll). */
let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => void (lenis = l);

/** Scroll the page to y: through Lenis when it runs, so the two never fight over the scroll position. */
export function scrollToY(y: number, { duration = 1.2, onComplete }: { duration?: number; onComplete?: () => void } = {}) {
  if (lenis) lenis.scrollTo(y, { duration, easing: travel, onComplete: () => onComplete?.() });
  else gsap.to(window, { scrollTo: y, duration, ease: TRAVEL, onComplete });
}

/** Scroll to the element with this id (pan-aware); smooth unless reduced motion. */
export function scrollToId(id: string, smooth = true) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = scrollTarget(el);
  if (!smooth || matchMedia("(prefers-reduced-motion: reduce)").matches) window.scrollTo(0, y);
  else scrollToY(y);
}

/** The live Lenis instance, or null. */
export const getLenis = () => lenis;
