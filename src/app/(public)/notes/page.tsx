import type { Metadata } from "next";
import { Buddy } from "@/components/exam-report";
import { HAND, Scribble } from "@/components/hand";
import Link from "@/components/link";
import { CarryOn, SubjectBar } from "@/components/notes-progress";
import { ReadNext } from "@/components/public-page";
import { RoadArt } from "@/components/roadmap-art";
import { GROUPS, isReady, LOOKS, notesFor, SUBJECTS, type NotesSubject } from "@/lib/notes";
import { crumbs, JsonLd, ORG, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = seo({ path: "/notes", title: "Programming Notes by Subject and Chapter", description: `Free programming notes from The Prime Step, arranged by chapter: Python, Java, C, C++, web development, SQL, Power BI, AI, DevOps and more. ${SUBJECTS.length} subjects, no sign-in.` });

const READY = SUBJECTS.filter(isReady), written = (s: NotesSubject) => s.chapters.filter((c) => c.body).map((c) => `${s.slug}/${c.slug}`);
const titles = Object.fromEntries(READY.flatMap((s) => s.chapters.filter((c) => c.body).map((c) => [`${s.slug}/${c.slug}`, `${s.name}: ${c.title}`])));

export default function Notes() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-2 pb-20 sm:px-8 sm:pb-28">
      <header className="relative flex items-center gap-10 overflow-hidden rounded-3xl bg-brand-soft p-6 sm:p-12"><div className="min-w-0 flex-1">
        <h1 className="text-5xl leading-none tracking-[-0.03em] sm:text-7xl">Notes</h1>
        <p className="mt-5 max-w-[46ch] text-lg sm:text-xl">Every idea starts with something from daily life, then a drawing, then code. Pick a subject and walk through it one small chapter at a time.</p>
        <CarryOn titles={titles} />
      </div><div aria-hidden className="relative shrink-0 max-lg:hidden"><RoadArt name="books" className="size-64" /><Buddy mood="great" className="absolute -bottom-2 -left-24 size-28" /><p className={`${HAND} absolute -top-1 -left-44 w-52 -rotate-3 text-center text-xl`}>New here? Begin with Python, chapter 1!<Scribble className="mx-auto mt-1 h-8 w-9" /></p></div></header>

      <section className="mt-12 sm:mt-16"><h2 className="text-2xl sm:text-3xl">Ready to read</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5">{READY.map((s) => (
          <li key={s.slug}><Link href={`/notes/${s.slug}`} className="lift group flex h-full flex-col rounded-3xl border border-line bg-surface p-5 sm:p-7">
            <span className="flex flex-1 items-start gap-5"><span className="min-w-0 flex-1"><span className="block text-3xl leading-tight font-semibold tracking-[-0.025em] [font-stretch:118%] group-hover:text-brand-strong sm:text-4xl">{s.name}</span><span className="mt-2 block text-muted">{LOOKS[s.slug]![1]}</span></span><RoadArt name={LOOKS[s.slug]![0]} className="-mt-2 size-24 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 sm:size-32" /></span>
            <SubjectBar keys={written(s)} />
          </Link></li>))}</ul></section>

      <section className="mt-14 sm:mt-20"><h2 className="text-2xl sm:text-3xl">On the way</h2><p className="mt-2 max-w-[60ch] text-muted">You can already see what each chapter will cover. We finish one subject at a time.</p>
        <div className="mt-7 space-y-9">{GROUPS.map(([name, slugs]) => [name, slugs.map((x) => notesFor(x)!).filter((s) => !isReady(s))] as const).filter(([, list]) => list.length).map(([name, list]) => (
          <div key={name}><h3 className="text-base! text-muted">{name}</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((s) => <li key={s.slug}><Link href={`/notes/${s.slug}`} className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand"><RoadArt name={LOOKS[s.slug]![0]} className="size-16 shrink-0" /><span className="min-w-0"><span className="block text-lg font-semibold group-hover:text-brand-strong">{s.name}</span><span className="mt-0.5 block text-sm text-muted">{s.slug === "devops" ? "Guides to read now" : LOOKS[s.slug]![1]}</span></span></Link></li>)}</ul></div>))}</div></section>

      <ReadNext title="Try it after you read it" items={[{ href: "/practice", title: "Practice problems", about: "52 solved problems in Python, Java, JavaScript, SQL and DSA." }, { href: "/notes/sql/relational-dbms-basics", title: "A chapter to begin with", about: "SQL from zero, in a small café. No coding needed, and you can run every query." }]} />
      <JsonLd graph={[crumbs([["Home", "/"], ["Notes", "/notes"]]), { "@type": "CollectionPage", "@id": `${SITE_URL}/notes#page`, url: `${SITE_URL}/notes`, name: "Programming notes", inLanguage: "en-IN", publisher: ORG }]} />
    </div>
  );
}
