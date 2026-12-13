import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/case/CaseStudy";
import { getProject, nextProject, projects } from "@/data/projects";

// Every project page is prerendered from generateStaticParams; the whole page depends on the slug.

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const p = getProject((await params).slug);
  return p
    ? { title: `${p.title} | {MARN}`, description: p.summary, alternates: { canonical: `/work/${p.slug}` } }
    : { title: "{MARN}" };
}

/** Frames 06-07 (desktop) and 12 (phone). */
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  return <CaseStudy key={p.slug} p={p} next={nextProject(slug)} />;
}
