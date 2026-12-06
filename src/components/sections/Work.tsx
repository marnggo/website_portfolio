"use client";

import { CaseStudies } from "@/components/sections/CaseStudies";
import { PhoneWork } from "@/components/sections/PhoneWork";
import { usePhone } from "@/lib/phone";

/** The work index: the drifting list beside its circle on wider screens, the cycling circles on a phone. */
export function Work() {
  return usePhone() ? <PhoneWork /> : <CaseStudies />;
}
