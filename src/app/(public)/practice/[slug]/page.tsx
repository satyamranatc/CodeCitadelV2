import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Code } from "@/components/notes-body";
import { Byline, H2, PublicPage, Questions, ReadNext, type Next } from "@/components/public-page";
import { notesFor } from "@/lib/notes";
import { anchor, PRACTICE, PRACTICE_ART, practiceFor, problemsIn } from "@/lib/practice";
import { PERSON, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => PRACTICE.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: PageProps<"/practice/[slug]">): Promise<Metadata> {
  const p = practiceFor((await params).slug);
  return p ? seo({ path: `/practice/${p.slug}`, title: p.title, description: p.description, type: "article", ownCard: true }) : {};
}

const Printed = ({ children, label }: { children: string; label: string }) => (
  <figure className="min-w-0"><figcaption className="mb-1.5 text-sm text-muted">{label}</figcaption><pre tabIndex={0} className="overflow-x-auto rounded-xl border border-line bg-sunken p-4 font-mono text-sm leading-relaxed"><code>{children}</code></pre></figure>
);

export default async function PracticePage({ params }: PageProps<"/practice/[slug]">) {
  const p = practiceFor((await params).slug);
  if (!p) notFound();
  const all = problemsIn(p), path = `/practice/${p.slug}`, notes = p.notes ? notesFor(p.notes) : undefined;
  const next: Next[] = [
    ...(notes ? [{ href: `/notes/${notes.slug}`, title: `${notes.name} notes`, about: `${notes.chapters.length} chapters, starting with ${notes.chapters[0]!.title}.` }] : []),
    ...p.next.map((s) => practiceFor(s)!).map((n) => ({ href: `/practice/${n.slug}`, title: `${n.name} practice`, about: n.description })),
  ];
  return (
    <PublicPage trail={[["Home", "/"], ["Practice", "/practice"], [p.name, path]]} art={PRACTICE_ART[p.slug]} h1={p.h1} intro={p.intro}
      graph={[{ "@type": ["LearningResource", "Article"], "@id": `${SITE_URL}${path}#practice`, headline: p.title, name: p.h1, description: p.description, url: `${SITE_URL}${path}`, image: `${SITE_URL}/opengraph-image`, inLanguage: "en-IN", learningResourceType: "Practice problems", educationalLevel: "Beginner", isAccessibleForFree: true, dateModified: p.updated, author: PERSON, publisher: { "@id": `${SITE_URL}/#org` } }]}>
      <div className="mt-14 grid grid-cols-1 gap-x-16 gap-y-12 sm:mt-20 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="Problems" className="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto"><h2 className="text-lg">{all.length} problems</h2>
          <ol className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-1">{all.map((x, i) => <li key={x.title}><a href={`#${anchor(x.title)}`} className="flex gap-3 rounded-lg py-1.5 text-muted hover:text-ink"><span className="num w-5 shrink-0 text-brand-strong">{i + 1}</span>{x.title}</a></li>)}</ol>
        </nav>
        <div className="min-w-0 space-y-16">
          {p.setup && <section><h2 className={H2}>The tables</h2><p className="mt-2 mb-5 text-muted">Run this once. Every question below uses these rows.</p><Code text={p.setup} /></section>}
          {p.groups.map((g) => (
            <section key={g.name}><h2 className={H2}>{g.name}</h2><p className="mt-2 text-muted">{g.about}</p>
              <div className="mt-6 space-y-5">{g.problems.map((x) => (
                <article key={x.title} id={anchor(x.title)} className="scroll-mt-20 rounded-3xl border border-line bg-surface p-5 sm:p-7">
                  <h3 className="text-xl">{all.indexOf(x) + 1}. {x.title}</h3><p className="mt-2 max-w-[65ch] text-lg">{x.ask}</p>
                  <details className="group mt-4"><summary className="inline-flex min-h-11 list-none items-center rounded-lg border border-line-strong px-4 font-medium transition-colors hover:bg-brand-soft [&::-webkit-details-marker]:hidden"><span className="group-open:hidden">Show the solution</span><span className="hidden group-open:inline">Hide the solution</span></summary>
                    <div className="mt-5 grid gap-5"><Code text={x.code} lang={p.lang === "sql" ? "mysql" : p.lang} /><Printed label={p.lang === "sql" ? "Result, columns separated by |" : "Output"}>{x.out}</Printed><p className="max-w-[65ch]"><strong className="font-semibold">Why it works.</strong> {x.why}</p></div>
                  </details>
                </article>
              ))}</div>
            </section>
          ))}
          <section><h2 className={H2}>Mistakes almost everyone makes</h2>
            <dl className="mt-6 grid grid-cols-1 gap-x-12 gap-y-6 sm:grid-cols-2">{p.mistakes.map(([a, b]) => <div key={a}><dt className="font-semibold">{a}</dt><dd className="mt-1 text-muted">{b}</dd></div>)}</dl>
          </section>
        </div>
      </div>
      <Questions items={p.faq} />
      <ReadNext items={next} />
      <div className="mt-12"><Byline updated={p.updated} note="Every solution is run before it is published." /></div>
    </PublicPage>
  );
}
