"use client";

import { useEffect } from "react";
import { scrollToId } from "@/lib/scrollTarget";

/** Arriving on "/#work" (say from a project page's menu): land where that panel shows, not where the pan starts. */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    // After the pans have pinned and Next has done its own hash scroll.
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(id, false)));
    return () => cancelAnimationFrame(raf);
  }, []);
  return null;
}
