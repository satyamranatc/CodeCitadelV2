import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { FocusButton } from "@/components/focus";
import { ReadingTime } from "@/components/reading";
import { ReadingLook } from "@/components/reading-look";
import { FinishChapter, RememberChapter } from "@/components/notes-progress";
import { RoadArt } from "@/components/roadmap-art";
import { ArrowRight, ArrowLeft, Clock } from "@/components/icons";
import { NotesSide } from "@/components/notes-side";
import { NotesBody } from "@/components/notes-body";
import { PracticeTables } from "@/components/notes-run";
import { Byline } from "@/components/public-page";
import { Opening } from "@/components/hand";
import { openerOf } from "@/lib/notes-openers";
import { LOOKS, notesFor, SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import { crumbs, JsonLd, PERSON, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

/** What was really run to make a subject's results, said at the foot of its chapters. Only what is true. */
const RAN: Record<string, string> = {
  sql: "Every query here was run on MySQL 8, and its result is shown as it came.", python: "Every example that shows a result was run on Python 3.12, and its output is shown as it came.",
  java: "Every example that shows a result was really run on Java 25, and its output is shown as it came.",
  "java-advanced": "Every example that shows a result was really run, and its output is shown as it came.", "power-bi-dax": "The numbers were worked out from the sample orders, not inside Power BI.",
  git: "Every terminal that shows an answer was really run with Git 2.54, in a fresh folder, and is shown as it came. Your commit ids will be different.",
  devops: "Terminals that show an answer were really run: shell scripts, kubectl dry runs, docker compose config and terraform fmt. Nothing here was run on AWS or on a live cluster. Addresses, names and account numbers are examples. Versions and prices are from December 2026.",
  pandas: "Every example that shows a result was really run with pandas 3.0, NumPy 2.5 and Matplotlib 3.11, and its tables and charts are shown as they came. The café and its numbers are made up. The copy button brings its tables along. The compiler on the page may have other versions, so a type or a chart can look a little different there.",
  pyspark: "Every example that shows a result was really run with Spark 4.3 on one computer, and its output is shown as it came. The copy button brings the café’s tables along. Kafka, Databricks and AWS steps were written from their guides in December 2026, not run.",
  ai: "Every example that shows a result was really run, with scikit-learn 1.9 and PyTorch 2.13, and its output is shown as it came. Another version can differ in the last digit.",
  "webdev-internals": "Every example that shows a result was really run on Python 3.12, and its output is shown as it came. Addresses such as api.shop.in are examples.",
  excel: "The screenshots are from the free Excel for the web, December 2026. In Excel on a computer some buttons stand elsewhere, and Power Query and Goal Seek are explained without pictures, because the free version doesn’t show them. The shops, people and numbers are made up.",
  tally: "TallyPrime runs only on Windows, so there are no screenshots here yet. Keys and menu names were compared with Tally’s own help for release 7.2.1, and tax rates, limits and dates with official government pages, on 23 December 2026. Rules change, so look again before you use them for a real business. The shops, people, numbers and GSTINs are made up, and the accounts were worked out by a program and balance.",
  networking: "The Python examples were really run. The output of ping, dig, nslookup, curl, nc and lsof was recorded on a Mac in December 2026 and shortened. Yours will differ. Addresses such as 203.0.113.7 and shop.in are examples.",
};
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
  const { s, c, at } = f, path = `/notes/${s.slug}/${c.slug}`, before = s.chapters[at - 1], after = s.chapters[at + 1], body = bodyFor(s.slug, c.slug), talk = openerOf(s.slug, c.slug);
  return (
    <div data-workspace={c.body && "read"} className="mx-auto max-w-7xl px-4 sm:px-8 lg:grid lg:grid-cols-[19rem_1fr]">
      {c.body && <><span aria-hidden className="read-line fixed inset-x-0 top-0 z-40 h-1 origin-left bg-brand" /><ReadingTime page={`${s.slug}/${c.slug}`} /><RememberChapter at={`${s.slug}/${c.slug}`} /></>}<NotesSide subject={s} at={c.slug} />
      <article className="min-w-0 pt-8 pb-20 lg:pt-6 lg:pb-16 lg:pl-10">
        <header className="relative flex items-center gap-8 rounded-3xl bg-brand-soft p-5 sm:p-9"><div className="min-w-0 flex-1">
          <p className="num flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1 pr-26 text-muted">Chapter {at + 1} of {s.chapters.length}{body && <span className="flex items-center gap-1.5"><Clock aria-hidden className="size-4.5" />{body.minutes} minutes</span>}{c.part && <span className="max-sm:hidden">{c.part}</span>}</p>
          <h1 className="mt-2 max-w-[22ch] text-3xl leading-[1.1] tracking-[-0.02em] text-balance sm:text-[2.75rem]">{c.title}</h1>
          {c.about && <p className="mt-4 max-w-[56ch] text-lg text-muted">{c.about}</p>}
        </div><RoadArt name={LOOKS[s.slug]![0]} className="size-36 shrink-0 max-md:hidden" />{body && <div className="absolute top-3 right-3 flex gap-2 sm:top-4 sm:right-4"><ReadingLook /><FocusButton /></div>}</header>
        <div data-read-text>{body && talk && <Opening you={talk[0]} reply={talk[1]} art={LOOKS[s.slug]![0]} name={s.name} />}
        {body ? <PracticeTables sql={body.setup}><NotesBody blocks={body.blocks} art={LOOKS[s.slug]![0]} /></PracticeTables> : (
          <div className="mt-6 rounded-3xl border-2 border-dashed border-line-strong px-6 py-10 sm:px-10 sm:py-12">
            <p className="text-3xl font-semibold tracking-[-0.02em] [font-stretch:118%] sm:text-4xl">Coming soon</p>
            <p className="mt-3 max-w-[52ch] text-lg text-muted">This chapter is still being written.{c.guides?.length ? " Part of it is ready in Deploybook:" : ""}</p>
            {c.guides && c.guides.length > 0 && <ul className="mt-5 grid gap-2">{c.guides.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-lg font-medium text-brand-strong underline underline-offset-4">{name}</a></li>)}</ul>}
          </div>
        )}</div>
        {!c.body && c.covers.length > 0 && <section className="mt-12"><h2 className="text-xl">What it will cover</h2><ul className="mt-4 grid grid-cols-1 gap-x-12 sm:grid-cols-2">{c.covers.map((t, n) => <li key={t} id={`topic-${n + 1}`} className="scroll-mt-20 border-t border-line py-3 target:font-medium target:text-brand-strong">{t}</li>)}</ul></section>}
        {body && <FinishChapter subject={s.slug} name={s.name} at={c.slug} all={s.chapters.filter((x) => x.body).map((x) => x.slug)} next={after && { slug: after.slug, title: after.title }} />}
        {body && <div className="mt-10 max-w-[66ch] text-base"><Byline updated={body.updated} note={RAN[s.slug] ?? ""} /></div>}
        <nav aria-label="Other chapters" className="mt-10 grid grid-cols-1 max-w-[52rem] gap-3 sm:grid-cols-2">
          {before ? <Link href={`/notes/${s.slug}/${before.slug}`} className="group flex items-center gap-4 rounded-2xl border border-line p-4 transition-colors hover:border-brand sm:p-5"><ArrowLeft aria-hidden className="size-5 shrink-0 text-muted transition-transform group-hover:-translate-x-1" /><span><span className="text-sm text-muted">Previous</span><span className="block font-semibold group-hover:text-brand-strong">{before.title}</span></span></Link> : <span className="max-sm:hidden" />}
          {after && <Link href={`/notes/${s.slug}/${after.slug}`} className="group flex items-center justify-end gap-4 rounded-2xl border border-line p-4 text-right transition-colors hover:border-brand sm:p-5"><span><span className="text-sm text-muted">Next</span><span className="block font-semibold group-hover:text-brand-strong">{after.title}</span></span><ArrowRight aria-hidden className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1" /></Link>}
        </nav>
      </article>
      <JsonLd graph={[crumbs([["Home", "/"], ["Notes", "/notes"], [s.name, `/notes/${s.slug}`], [c.title, path]]), ...(body ? [{ "@type": ["LearningResource", "Article"], "@id": `${SITE_URL}${path}#notes`, headline: `${c.title}: ${s.name} Notes`, description: c.about, url: `${SITE_URL}${path}`, image: `${SITE_URL}/opengraph-image`, inLanguage: "en-IN", learningResourceType: "Notes", educationalLevel: "Beginner", isAccessibleForFree: true, dateModified: body.updated, author: PERSON, publisher: { "@id": `${SITE_URL}/#org` } }] : [])]} />
    </div>
  );
}
