/**
 * The site's two motion curves. Arrive: anything entering, following the pointer, or answering a
 * hover or click. Travel: anything moving between states, leaving, or carried by scroll.
 * The {MARN} brace slam keeps its elastic as the one signature exception.
 * CSS twins: --ease-arrive and --ease-travel (Tailwind: ease-arrive, ease-travel).
 */
export const ARRIVE = "expo.out"; // ~ cubic-bezier(0.16, 1, 0.3, 1)
export const TRAVEL = "sine.inOut"; // ~ cubic-bezier(0.37, 0, 0.63, 1)
/** TRAVEL as a plain function, for Lenis. */
export const travel = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
