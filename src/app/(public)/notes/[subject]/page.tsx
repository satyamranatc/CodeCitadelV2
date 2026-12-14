import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { NotesSide } from "@/components/notes-side";
import { textLink } from "@/components/public-page";
import { LinkButton } from "@/components/ui";
import { DEPLOYBOOK, isReady, notesFor, SUBJECTS } from "@/lib/notes";
import { crumbs, JsonLd, PERSON, seo } from "@/lib/seo";
import { AUTHOR, SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.map((s) => ({ subject: s.slug }));
export async function generateMetadata({ params }: PageProps<"/notes/[subject]">): Promise<Metadata> {
  const s = notesFor((await params).subject);
  if (!s) return {};
  const first = s.chapters.slice(0, 3).map((c) => c.title).join(", ");
  return seo({ path: `/notes/${s.slug}`, ownCard: true, index: isReady(s) || s.chapters.some((c) => c.guides?.length),
    title: s.slug === "devops" ? "DevOps Notes for Beginners: Linux to Kubernetes" : isReady(s) ? `${s.name} Notes for Beginners, With Diagrams` : `${s.name} Notes: ${s.chapters.length} Chapters`,
    description: s.slug === "devops" ? "DevOps notes in 9 stages by Satyam Rana: Git, AWS, EC2, Docker, Nginx, Kubernetes, CI/CD, Terraform and Grafana, in plain English, with guides you can read today." : `${s.name} notes in ${s.chapters.length} chapters, starting with ${first}. Free to read, from The Prime Step, Indore.` });
}

export default async function SubjectNotes({ params }: PageProps<"/notes/[subject]">) {
  const s = notesFor((await params).subject);
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:grid lg:grid-cols-[19rem_1fr]">
      <NotesSide subject={s} />
      <div className="min-w-0 pt-8 pb-20 lg:py-16 lg:pl-14">
        <h1 className="text-4xl leading-[1.06] tracking-[-0.025em] sm:text-6xl">{s.name} notes</h1>
        {s.slug === "devops"
          ? <><p className="mt-5 max-w-[60ch] text-lg text-muted">Nine stages, from your first command to running real apps in the cloud. The chapters are being written here. Many are already finished in <a className={textLink} href={DEPLOYBOOK} target="_blank" rel="noopener">Deploybook</a>, {AUTHOR.name}&rsquo;s own guide, and each chapter links to them.</p><div className="mt-7"><LinkButton href={`/notes/devops/${s.chapters[0]!.slug}`}>Start with {s.chapters[0]!.title}</LinkButton></div></>
          : isReady(s) ? <><p className="mt-5 max-w-[60ch] text-lg text-muted">{s.chapters.length} chapters that start from zero and go all the way to interview questions. Each idea comes with an everyday example, a drawing, and {s.slug === "sql" ? "queries" : "code"} you can run on the page.</p><div className="mt-7"><LinkButton href={`/notes/${s.slug}/${s.chapters[0]!.slug}`}>Start with {s.chapters[0]!.title}</LinkButton></div></>
          : <p className="mt-5 max-w-[60ch] text-lg text-muted">{s.chapters.length} chapters, in the order they make sense. The notes are coming soon. Until then, this shows what each chapter will cover.</p>}
        <ol className="mt-12 border-b border-line">{s.chapters.map((c, i) => (
          <li key={c.slug} className="border-t border-line"><Link href={`/notes/${s.slug}/${c.slug}`} className="group grid grid-cols-[2.5rem_1fr] py-5"><span aria-hidden className="num pt-1 font-medium text-brand-strong">{i + 1}</span>
            <div><div className="flex flex-wrap items-baseline justify-between gap-x-6"><h2 className="text-xl group-hover:text-brand-strong">{c.title}</h2>{!c.body && <span className="text-sm text-muted">{c.guides?.length ? `${c.guides.length} ${c.guides.length === 1 ? "guide" : "guides"} to read now` : "Coming soon"}</span>}</div>{c.about && <p className="mt-1 max-w-[68ch] text-muted">{c.about}</p>}</div></Link></li>
        ))}</ol>
      </div>
      <JsonLd graph={[crumbs([["Home", "/"], ["Notes", "/notes"], [s.name, `/notes/${s.slug}`]]), ...(s.slug === "devops" ? [{ "@type": "CollectionPage", "@id": `${SITE_URL}/notes/devops#page`, url: `${SITE_URL}/notes/devops`, name: "DevOps notes", inLanguage: "en-IN", author: PERSON }] : [])]} />
    </div>
  );
}
