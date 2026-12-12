import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Byline, H2, PublicPage, Questions, ReadNext, type Next } from "@/components/public-page";
import { LinkButton } from "@/components/ui";
import { COURSES, courseFor, partsOf, sizeOf } from "@/lib/courses";
import { CLASS_MINUTES } from "@/lib/plans";
import { practiceFor } from "@/lib/practice";
import { ORG, PERSON, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => COURSES.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const c = courseFor((await params).slug);
  return c ? seo({ path: `/courses/${c.slug}`, title: c.title, description: c.description, ownCard: true }) : {};
}

const Lesson = ({ under, children }: { under: boolean; children: string }) => under ? <h4 className="text-lg font-semibold">{children}</h4> : <h3 className="text-lg font-semibold">{children}</h3>;

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const c = courseFor((await params).slug);
  if (!c) notFound();
  const parts = partsOf(c), practice = c.practice ? practiceFor(c.practice) : undefined, path = `/courses/${c.slug}`;
  const before = parts.map((_, i) => parts.slice(0, i).reduce((n, p) => n + p.lessons.length, 0));
  const next: Next[] = [
    ...(practice ? [{ href: `/practice/${practice.slug}`, title: `${practice.name} practice`, about: practice.description }] : []),
    ...c.next.map((s) => courseFor(s)!).map((n) => ({ href: `/courses/${n.slug}`, title: n.name, about: n.description })),
  ];
  return (
    <PublicPage trail={[["Home", "/"], ["Courses", "/courses"], [c.name, path]]} h1={c.h1} intro={c.intro}
      aside={<div className="grid gap-5 lg:pb-1"><p className="num text-lg"><strong className="block text-4xl font-semibold [font-stretch:114%]">{sizeOf(c)}</strong>{c.plan ? <span className="text-muted">of {CLASS_MINUTES} minutes each</span> : <span className="text-muted">in the order we teach them</span>}</p><div className="flex flex-wrap gap-3"><LinkButton href="/callback">Ask about this course</LinkButton></div></div>}
      graph={[{ "@type": "Course", "@id": `${SITE_URL}${path}#course`, name: c.name, description: c.description, url: `${SITE_URL}${path}`, inLanguage: "en-IN", provider: ORG, author: PERSON, dateModified: c.updated, teaches: c.after }]}>
      <section className="mt-14 rounded-3xl bg-sunken px-6 py-8 sm:mt-20 sm:px-10 sm:py-10"><h2 className="text-xl">By the end you can</h2>
        <ul className="mt-5 grid gap-x-12 gap-y-3 sm:grid-cols-2">{c.after.map((a) => <li key={a} className="flex gap-3"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />{a}</li>)}</ul>
      </section>
      <div className="mt-16 space-y-16 sm:mt-24">
        <h2 className={H2}>{c.plan ? "Every class, in order" : "Every module, in order"}</h2>
        {parts.map((p, i) => (
          <section key={p.title} className={p.title ? "grid gap-x-12 gap-y-4 lg:grid-cols-[16rem_1fr]" : ""}>
            {p.title && <h3 className="text-xl lg:sticky lg:top-6 lg:self-start">{p.title}</h3>}
            <ol start={before[i]! + 1} className="border-b border-line">{p.lessons.map((l, n) => (
              <li key={l.title} className="grid grid-cols-[2.5rem_1fr] border-t border-line py-4"><span aria-hidden className="num pt-px font-medium text-brand-strong">{before[i]! + n + 1}</span>
                <div><Lesson under={Boolean(p.title)}>{l.title}</Lesson>{l.about && <p className="mt-0.5 max-w-[70ch]">{l.about}</p>}{l.points.length > 0 && <p className="mt-1.5 max-w-[80ch] text-muted">{l.points.join(" · ")}</p>}</div>
              </li>
            ))}</ol>
          </section>
        ))}
      </div>
      <Questions items={c.faq} />
      <ReadNext items={next} />
      <div className="mt-12"><Byline updated={c.updated} note="Teachers may change the pace to suit a batch." /></div>
    </PublicPage>
  );
}
