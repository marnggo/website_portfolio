let finish!: () => void;

/** Resolves once the loader has handed over to the hero, or was skipped. */
export const introDone = new Promise<void>((r) => (finish = r));
export const finishIntro = () => finish();
