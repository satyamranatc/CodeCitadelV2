import Link from "@/components/link";
import { FindTopic } from "@/components/notes-find";
import { ChapterMark, Topics } from "@/components/notes-progress";
import { cx } from "@/components/ui";
import { exampleOf, listOf, type NotesSubject } from "@/lib/notes";

const Chapters = ({ subject: s, at }: { subject: NotesSubject; at?: string }) => (
  <ol className="space-y-0.5">{s.chapters.map((c, i) => (
    <li key={c.slug}>{c.part && c.part !== s.chapters[i - 1]?.part && <p className={cx("px-3 pb-1 text-sm font-semibold text-ink", i > 0 && "pt-5")}>{c.part}</p>}<Link href={`/notes/${s.slug}/${c.slug}`} aria-current={c.slug === at ? "page" : undefined} className={cx("flex min-h-11 items-baseline gap-3 rounded-lg px-3 py-2.5 leading-snug transition-colors", c.slug === at ? "bg-brand-soft font-medium text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink")}><ChapterMark id={`${s.slug}/${c.slug}`} n={i + 1} />{c.title}</Link>
      {c.slug === at && c.covers.length > 0 && <Topics names={c.covers} />}
    </li>
  ))}</ol>
);

/** The chapters of one subject: beside the page on a laptop, folded above it on a phone. */
export function NotesSide({ subject, at }: { subject: NotesSubject; at?: string }) {
  const head = <><Link href={listOf(subject)} className="tap text-muted hover:text-ink">All subjects</Link><p className="mt-2 text-2xl font-semibold [font-stretch:114%]"><Link href={`/notes/${subject.slug}`} className="tap hover:text-brand-strong">{subject.name}</Link></p></>;
  return (
    <>
      <nav data-shell aria-label={`${subject.name} chapters`} className="hidden lg:block lg:border-r lg:border-line"><div className="sticky top-0 max-h-dvh overflow-y-auto py-10 pr-6"><div className="px-3 pb-5">{head}<FindTopic subject={subject.slug} name={subject.name} inline className="-mx-1 mt-4" /></div><Chapters subject={subject} at={at} /></div></nav>
      <div data-shell className="pt-5 lg:hidden">{head}
        <FindTopic subject={subject.slug} name={subject.name} example={exampleOf(subject)} className="mt-4" />
        <details className="group mt-3 rounded-xl border border-line"><summary className="flex min-h-12 list-none items-center justify-between px-4 font-medium [&::-webkit-details-marker]:hidden">{subject.chapters.length} chapters<span aria-hidden className="text-xl leading-none text-muted transition-transform group-open:rotate-45">+</span></summary><nav aria-label={`${subject.name} chapters`} className="border-t border-line p-2"><Chapters subject={subject} at={at} /></nav></details>
      </div>
    </>
  );
}
