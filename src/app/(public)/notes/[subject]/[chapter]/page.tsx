import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { ReadingTime } from "@/components/reading";
import { NotesSide } from "@/components/notes-side";
import { NotesBody } from "@/components/notes-body";
import { PracticeTables } from "@/components/notes-run";
import { Byline } from "@/components/public-page";
import { notesFor, SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import { crumbs, JsonLd, PERSON, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.flatMap((s) => s.chapters.map((c) => ({ subject: s.slug, chapter: c.slug })));
const find = async (params: PageProps<"/notes/[subject]/[chapter]">["params"]) => {
  const { subject, chapter } = await params, s = notesFor(subject), at = s?.chapters.findIndex((c) => c.slug === chapter) ?? -1;
  return s && at >= 0 ? { s, at, c: s.chapters[at]! } : null;
};
/** An unwritten chapter stays out of Google, because an empty page in search results counts against the whole site. */
export async function generateMetadata({ params }: PageProps<"/notes/[subject]/[chapter]">): Promise<Metadata> {
  const f = await find(params);
  return f ? seo({ path: `/notes/${f.s.slug}/${f.c.slug}`, title: `${f.c.title}: ${f.s.name} Notes`, description: `${f.c.about || f.c.title} Chapter ${f.at + 1} of the ${f.s.name} notes from The Prime Step, Indore.`, type: "article", index: Boolean(f.c.body) }) : {};
}

export default async function ChapterNotes({ params }: PageProps<"/notes/[subject]/[chapter]">) {
  const f = await find(params);
  if (!f) notFound();
  const { s, c, at } = f, path = `/notes/${s.slug}/${c.slug}`, before = s.chapters[at - 1], after = s.chapters[at + 1], body = bodyFor(s.slug, c.slug);
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:grid lg:grid-cols-[19rem_1fr]">
      {c.body && <ReadingTime page={`${s.slug}/${c.slug}`} />}<NotesSide subject={s} at={c.slug} />
      <article className="min-w-0 pt-8 pb-20 lg:py-16 lg:pl-14">
        <p className="num text-muted">Chapter {at + 1} of {s.chapters.length}{body && `, about ${body.minutes} minutes`}</p>
        <h1 className="mt-2 max-w-[22ch] text-3xl leading-[1.1] tracking-[-0.02em] sm:text-5xl">{c.title}</h1>
        {c.about && <p className="mt-5 max-w-[60ch] text-lg text-muted">{c.about}</p>}
        {body ? <PracticeTables sql={body.setup}><NotesBody blocks={body.blocks} /></PracticeTables> : (
          <div className="mt-10 rounded-3xl bg-brand-soft px-6 py-10 sm:px-10 sm:py-12">
            <p className="text-3xl font-semibold tracking-[-0.02em] [font-stretch:118%] sm:text-4xl">Coming soon</p>
            <p className="mt-3 max-w-[52ch] text-lg text-muted">This chapter is still being written.{c.guides?.length ? " Part of it is ready in Deploybook:" : ""}</p>
            {c.guides && c.guides.length > 0 && <ul className="mt-5 grid gap-2">{c.guides.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-lg font-medium text-brand-strong underline underline-offset-4">{name}</a></li>)}</ul>}
          </div>
        )}
        {!c.body && c.covers.length > 0 && <section className="mt-12"><h2 className="text-xl">What it will cover</h2><ul className="mt-4 grid gap-x-12 sm:grid-cols-2">{c.covers.map((t, n) => <li key={t} id={`topic-${n + 1}`} className="scroll-mt-20 border-t border-line py-3 target:font-medium target:text-brand-strong">{t}</li>)}</ul></section>}
        {body && <div className="mt-14 max-w-[66ch]"><Byline updated={body.updated} note={s.slug === "sql" ? "Every query here was run on MySQL 8, and its result is shown as it came." : `Every example that shows a result was run on ${s.name} 3.12, and its output is shown as it came.`} /></div>}
        <nav aria-label="Other chapters" className="mt-14 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          {before ? <Link href={`/notes/${s.slug}/${before.slug}`} className="group"><span className="text-muted">Previous</span><span className="block text-lg font-medium group-hover:text-brand-strong">{before.title}</span></Link> : <span />}
          {after && <Link href={`/notes/${s.slug}/${after.slug}`} className="group sm:text-right"><span className="text-muted">Next</span><span className="block text-lg font-medium group-hover:text-brand-strong">{after.title}</span></Link>}
        </nav>
      </article>
      <JsonLd graph={[crumbs([["Home", "/"], ["Notes", "/notes"], [s.name, `/notes/${s.slug}`], [c.title, path]]), ...(body ? [{ "@type": ["LearningResource", "Article"], "@id": `${SITE_URL}${path}#notes`, headline: `${c.title}: ${s.name} Notes`, description: c.about, url: `${SITE_URL}${path}`, image: `${SITE_URL}/opengraph-image`, inLanguage: "en-IN", learningResourceType: "Notes", educationalLevel: "Beginner", isAccessibleForFree: true, dateModified: body.updated, author: PERSON, publisher: { "@id": `${SITE_URL}/#org` } }] : [])]} />
    </div>
  );
}
