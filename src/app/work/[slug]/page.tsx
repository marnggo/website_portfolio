import Link from "next/link";
import { notFound } from "next/navigation";
import { FadeContent } from "@/components/FadeContent";
import { Menu } from "@/components/Menu";
import { BTN } from "@/components/project/CircleScene";
import { CloseUpShot, DetailTitle, NextLink, Slit } from "@/components/project/Detail";
import { ProjectScene } from "@/components/project/ProjectScene";
import { getProject, nextProject, projects, type Project } from "@/data/projects";
import { u } from "@/lib/stage";

// Every project page is prerendered from generateStaticParams; the whole page depends on the slug.
export const instant = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const p = getProject((await params).slug);
  return { title: p ? `${p.name} · {MARN}` : "{MARN}" };
}

/** Frames "Landscape B.1 Letterbox + close-ups — …" (90:155 …). Scrolling page, scaled by width only. */
function DetailView({ p, next }: { p: Project; next: Project }) {
  return (
    <section
      id="details"
      className="ph-d relative font-inter"
      style={{ ["--u" as string]: "calc(100vw / 1440)", ["--ink" as string]: p.detailInk, ["--panel" as string]: p.color, background: p.color, color: p.detailInk }}
      aria-label={`${p.name} details`}
    >
      <div className="relative" style={{ height: u(64) }}>
        <Link href="/#work" data-back className={`${BTN} ph-d-back absolute`} style={{ left: u(45), top: u(16), fontSize: u(14) }}>
          <span aria-hidden className="transition-transform duration-300 ease-arrive group-hover:-translate-x-1">←</span>
          Back to work
        </Link>
      </div>
      <header className="ph-d-head flex items-end justify-between" style={{ height: u(296.33 - 64 - 14), paddingLeft: u(40) }}>
        <DetailTitle name={p.name} size={p.titleSize} />
        <p className="ph-d-intro leading-[1.4]" style={{ width: u(512), marginRight: u(48), marginBottom: u(24), fontSize: u(18) }}>
          {p.intro}
        </p>
      </header>
      <Slit src={p.slit.src} alt={`${p.name} home page`} offset={p.slit.offset} />
      <div className="ph-d-points mx-auto flex flex-col text-center leading-[1.4]" style={{ width: u(900), marginTop: u(48), gap: u(19.4), fontSize: u(21) }}>
        {p.points.map((t, i) => (
          <FadeContent key={t} blur delay={i * 120}>
            <p>{t}</p>
          </FadeContent>
        ))}
      </div>
      <div className="ph-d-shots flex justify-center" style={{ marginTop: u(63.67) }}>
        {p.closeUps.map((c, i) => (
          <FadeContent key={c.src} blur delay={i * 150}>
            <figure className="ph-d-fig flex flex-col items-center text-center leading-[1.4]" style={{ width: u(600), gap: u(16), fontSize: u(16) }}>
              <CloseUpShot c={c} />
              <figcaption className="ph-d-cap" style={{ width: u(480) }}>{c.caption}</figcaption>
            </figure>
          </FadeContent>
        ))}
      </div>
      {p.note && (
        <p className="ph-d-note text-center leading-[1.3] opacity-80" style={{ marginTop: u(48), fontSize: u(14) }}>
          {p.note}
        </p>
      )}
      <div className="ph-d-foot flex items-start justify-between" style={{ padding: `${u(71)} ${u(48)} ${u(48)}` }}>
        <p className="flex items-start" style={{ gap: u(14) }}>
          <span className="font-outfit font-black leading-[1.26] whitespace-nowrap" style={{ fontSize: u(56) }}>
            {p.number}
          </span>
          <span className="leading-[1.3]" style={{ width: u(240), fontSize: u(14), marginTop: u(39) }}>
            {p.numberCaption}
          </span>
        </p>
        <NextLink href={`/work/${next.slug}`} color={next.color} className="ph-d-next group flex items-center font-outfit font-bold leading-[1.26]" style={{ fontSize: u(28), marginTop: u(28) }}>
          {/* The dot the flood grows from: it swells on hover so the click's next move is already in view. */}
          <span
            data-next-dot
            aria-hidden
            className="mr-[0.4em] inline-block size-[0.55em] rounded-full ring-2 ring-current transition-[scale] duration-500 ease-arrive group-hover:scale-[1.6] group-active:scale-[1.3]"
            style={{ background: next.color }}
          />
          <span className="transition-transform duration-500 ease-arrive group-hover:translate-x-[0.3em]">Next: {next.name}</span>
        </NextLink>
      </div>
    </section>
  );
}

export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const next = nextProject(slug);
  return (
    <>
      <Menu />
      <main>
        <ProjectScene p={p} next={next}>
          <DetailView p={p} next={next} />
        </ProjectScene>
      </main>
    </>
  );
}
