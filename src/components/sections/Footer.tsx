import { ContactLinks } from "@/components/ContactLinks";
import { FadeContent } from "@/components/FadeContent";
import { ConnectTitle, FooterMark } from "@/components/FooterType";
import { Rule } from "@/components/Rule";
import { contactEmail } from "@/data/projects";
import { at } from "@/lib/stage";

// Raised from 512 into the top third, so the frame's ink is not all below the middle.
const HORIZON = 340;

/** Frame "Footer VX" (114:38). */
export function Footer() {
  return (
    <footer id="contact" className="stage bg-white">
      <Rule x1={0} x2={1440} y={HORIZON} className="ph-foot-rule" />
      <FadeContent blur className="ph-foot-title" style={at({ l: 39, cy: 238, fs: 77 })}>
        <ConnectTitle />
      </FadeContent>
      <ContactLinks line={HORIZON} />
      <FadeContent blur duration={1400} delay={150} className="ph-foot-mark" style={at({ l: 39, cy: 673 - 80, fs: 300 })}>
        <FooterMark />
      </FadeContent>
      <p className="ph-foot-copy text-right font-inter leading-[1.4]" style={at({ r: 1429, b: 944, fs: 18 })}>
        <a href={`mailto:${contactEmail}`} className="underline-offset-4 hover:underline">{contactEmail}</a>
        <br />
        <small className="text-[0.778em]">© 2026 Marione Galman. All rights reserved.</small>
      </p>
    </footer>
  );
}
