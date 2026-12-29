import { useSyncExternalStore } from "react";

/** One media query as a hook's subscribe and snapshot. */
const media = (query: string) =>
  [
    (cb: () => void) => {
      const m = matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(query).matches,
  ] as const;

/** Phone layout below this width; matches Tailwind's `md`. */
const PHONE = media("(max-width: 767px)");
const NARROW = media("(max-width: 1279px)");

/** True on a phone-width screen. The server renders the desktop layout; the loader covers the swap on a phone. */
export const usePhone = () => useSyncExternalStore(...PHONE, () => false);

/** True on a phone and on a tablet, where a 1440-wide frame of cards would be too small to read. */
export const useNarrow = () => useSyncExternalStore(...NARROW, () => false);

/** Phone px -> CSS length, scaled by --m (1 on a 390-wide phone). */
export const m = (n: number) => `calc(var(--m) * ${n})`;

/**
 * False on the server and the hydrating render, true once the client has committed: usePhone() is settled
 * by then, so entrance timelines gated on it build once, on the real layout.
 */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
