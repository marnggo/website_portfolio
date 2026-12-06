import { HashScroll } from "@/components/HashScroll";
import { HorizontalPan } from "@/components/HorizontalPan";
import { Menu } from "@/components/Menu";
import { Work } from "@/components/sections/Work";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { Loading } from "@/components/sections/Loading";
import { Quote } from "@/components/sections/Quote";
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
        <Quote top={47} lines={["I’m always open to", "CRAZY IDEAS.", "Let’s make yours happen."]} />
      </main>
      <Footer />
      <HashScroll />
    </>
  );
}
