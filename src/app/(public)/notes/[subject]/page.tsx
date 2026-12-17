import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { ChevronLeft } from "@/components/icons";
import { NotesRoad, ToCourses } from "@/components/notes-progress";
import { RoadArt } from "@/components/roadmap-art";
import { textLink } from "@/components/public-page";
import { DEPLOYBOOK, isReady, LOOKS, notesFor, SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import { crumbs, JsonLd, PERSON, seo } from "@/lib/seo";
import { AUTHOR, SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.map((s) => ({ subject: s.slug }));
export async function generateMetadata({ params }: PageProps<"/notes/[subject]">): Promise<Metadata> {
  const s = notesFor((await params).subject);
  if (!s) return {};
  const first = s.chapters.slice(0, 3).map((c) => c.title).join(", ");
  return seo({ path: `/notes/${s.slug}`, ownCard: true, index: isReady(s) || s.chapters.some((c) => c.guides?.length),
    title: s.slug === "devops" ? "DevOps Notes for Beginners: Linux to Kubernetes" : s.slug === "java-advanced" ? "Advanced Java Notes After OOP, Ready for Spring Boot" : s.slug === "power-bi-dax" ? "Power BI DAX Notes for Beginners, With Diagrams" : s.slug === "networking" ? "Networking Notes for Web Developers, With Diagrams" : isReady(s) ? `${s.name} Notes for Beginners, With Diagrams` : `${s.name} Notes: ${s.chapters.length} Chapters`,
    description: s.slug === "devops" ? "DevOps notes in 9 stages by Satyam Rana: Git, AWS, EC2, Docker, Nginx, Kubernetes, CI/CD, Terraform and Grafana, in plain English, with guides you can read today." : `${s.name} notes in ${s.chapters.length} chapters, starting with ${first}. Free to read, from The Prime Step, Indore.` });
}

export default async function SubjectNotes({ params }: PageProps<"/notes/[subject]">) {
  const s = notesFor((await params).subject);
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 pt-4 pb-20 sm:px-8 sm:pt-6">
      <div className="mb-3 flex items-center justify-between gap-3"><Link href="/notes" className="-ml-1 inline-flex min-h-11 items-center gap-1 pr-3 font-medium text-brand-strong"><ChevronLeft aria-hidden className="size-5.5" />All subjects</Link><ToCourses /></div>
      <header className="flex items-center gap-8 rounded-3xl bg-brand-soft p-5 sm:p-9"><div className="min-w-0 flex-1">
        <h1 className="text-4xl leading-[1.06] tracking-[-0.025em] sm:text-6xl">{s.name}{!s.name.includes(" for ") && " notes"}</h1>
        <p className="mt-4 max-w-[46ch] text-xl">{LOOKS[s.slug]![1]}</p>
        <p className="mt-3 max-w-[60ch] text-muted">{s.slug === "devops" ? <>Nine stages, from your first command to running real apps in the cloud. The chapters are being written here. Many are already finished in <a className={textLink} href={DEPLOYBOOK} target="_blank" rel="noopener">Deploybook</a>, {AUTHOR.name}&rsquo;s own guide, and each chapter links to them.</>
          : isReady(s) ? `${s.chapters.length} chapters that start ${s.slug === "java-advanced" ? "right after OOP and end where Spring Boot begins" : "from zero and go all the way to interview questions"}. Each idea comes with an everyday example, a drawing, and ${s.slug === "sql" ? "queries" : s.slug === "power-bi-dax" ? "formulas" : s.slug === "networking" ? "commands" : "code"}${["sql", "python", "java-advanced"].includes(s.slug) ? " you can run on the page" : s.slug === "networking" ? " to try on your own computer" : " to read along with"}.`
          : `${s.chapters.length} chapters, in the order they make sense. The notes are coming soon. Until then, this shows what each chapter will cover.`}</p>
      </div><RoadArt name={LOOKS[s.slug]![0]} className="size-44 shrink-0 max-md:hidden lg:size-52" /></header>
      <NotesRoad subject={s.slug} name={s.name} stops={s.chapters.map((c) => ({ slug: c.slug, title: c.title, about: c.about, part: c.part, topics: c.covers.length, guides: c.guides?.length ?? 0, minutes: bodyFor(s.slug, c.slug)?.minutes ?? 0 }))} />
      <JsonLd graph={[crumbs([["Home", "/"], ["Notes", "/notes"], [s.name, `/notes/${s.slug}`]]), ...(s.slug === "devops" ? [{ "@type": "CollectionPage", "@id": `${SITE_URL}/notes/devops#page`, url: `${SITE_URL}/notes/devops`, name: "DevOps notes", inLanguage: "en-IN", author: PERSON }] : [])]} />
    </div>
  );
}
