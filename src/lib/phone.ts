import { useSyncExternalStore } from "react";

/** Phone layout below this width; matches Tailwind's `md`. */
const QUERY = "(max-width: 767px)";

const subscribe = (cb: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** True on a phone-width screen. The server renders the desktop layout; the loader covers the swap on a phone. */
export const usePhone = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);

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
