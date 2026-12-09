import { HashScroll } from "@/components/HashScroll";
import { HorizontalPan } from "@/components/HorizontalPan";
import { Menu } from "@/components/Menu";
import { Work } from "@/components/sections/Work";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { Loading } from "@/components/sections/Loading";
import { Quote } from "@/components/sections/Quote";
import { contactEmail } from "@/data/projects";
import { Skills } from "@/components/sections/Skills";

// Frames in site order; the hero and the work index pan sideways while pinned.
export default function Home() {
  return (
    <>
      <Loading />
      <Menu />
      <main>
        <HorizontalPan hold={0.1}>
          <Hero />
          <Work />
        </HorizontalPan>
        <Skills />
        <Quote>
          I design and build pages, AI tools and creative software. Email{" "}
          <a href={`mailto:${contactEmail}`} className="underline decoration-2 underline-offset-[0.12em] hover:decoration-4">
            {contactEmail}
          </a>{" "}
          with what you’re making, and I’ll reply within two working days.
        </Quote>
      </main>
      <Footer />
      <HashScroll />
    </>
  );
}
