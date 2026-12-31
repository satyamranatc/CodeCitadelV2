import { CONCEPTS } from "./knowledge";
import { isReady, SUBJECTS } from "./notes";

export interface SyllabusLink { label: string; href: string }
export interface SyllabusTopic { title: string; done: boolean }
/** One part of a class's syllabus, with where to read it, practise it and be tested on it. */
export interface SyllabusPart { title: string; about: string; topics: SyllabusTopic[]; done: number; links: SyllabusLink[] }

/** Words that say nothing about what a part teaches. */
const EMPTY = new Set("a an and are at by first for from how in into is it its more of on one or part real self the their to up use using what when why with work working your you basics introduction advanced practice".split(" "));
const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").split(" ").filter((w) => w.length > 1 && !EMPTY.has(w)).map((w) => w.replace(/(?<=[a-z]{3})(ies|s)$/, (x) => (x === "ies" ? "y" : ""))));
/** Where a subject is practised. Subjects that mix many tools have no single place, so there the part's own name decides. */
const PRACTISE: [RegExp, string][] = [[/^(html|css)$/i, "/design"], [/^javascript$/i, "/javascript"], [/^react(\.?js)?$/i, "/react"], [/^sql$/i, "/data-lab/sql"], [/^(python|java|c|c\+\+)$/i, "/problems"], [/spoken english/i, "/communication/english"]];
const PART: [RegExp, string][] = [[/\bsql\b/i, "/data-lab/sql"], [/python|pandas|numpy|clean|visuali|matplotlib|explor/i, "/data-lab/python"]];

const ready = SUBJECTS.filter(isReady), notesOf = (name: string) => ready.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
/** The chapter that teaches this part: the one sharing the most words with it. The part's own name counts most, and a weak match is no match. */
export function chapterFor(subject: string, title: string, topics: string[]) {
  const s = notesOf(subject); if (!s) return null;
  const name = words(title), inside = words(topics.join(" ")), own = words(s.name), written = s.chapters.filter((c) => c.body);
  if (/^getting started$/i.test(title.trim())) return { title: written[0]!.title, href: `/notes/${s.slug}/${written[0]!.slug}` };
  // The subject's own name in a chapter's title proves nothing: "Using Java for real work" isn't about "What Java Is".
  const best = written.map((c) => { const t = new Set([...words(c.title)].filter((w) => !own.has(w))), all = words(`${c.title} ${c.slug} ${c.covers.join(" ")}`); let n = 0; for (const w of name) n += t.has(w) ? 4 : all.has(w) ? 2 : 0; for (const w of inside) n += t.has(w) ? 1.5 : all.has(w) ? 0.5 : 0; return { c, n }; }).sort((a, b) => b.n - a.n)[0];
  return best && best.n >= 3 ? { title: best.c.title, href: `/notes/${s.slug}/${best.c.slug}` } : null;
}
/** Read, practise, test: the same three for every part, taken from the notes, the practice and the exams of that subject. */
export function linksFor(subject: string, title: string, topics: string[]): SyllabusLink[] {
  if (!subject) return [];
  // A course made of several subjects names each part "CSS: Layout", and then that is the subject. A mixed course may name one in the part, like "SQL for real questions".
  const inner = /^([^:]+): (.+)$/.exec(title), own = inner && SUBJECTS.some((s) => s.name.toLowerCase() === inner[1]!.toLowerCase()) ? inner[1]! : subject, name = own === subject ? title : inner![2]!;
  const home = notesOf(own), named = home ? null : ready.find((s) => new RegExp(`\\b${s.name.split(" ").slice(0, 2).join(" ").replace(/ DAX$/, "").replace(/[+.]/g, "\\$&")}\\b`, "i").test(name) && s.name.length > 2);
  const chapter = home ? chapterFor(own, name, topics) : named ? { title: named.name, href: `/notes/${named.slug}` } : null, near = chapter && CONCEPTS.find((c) => c.learn.some((l) => l.href === chapter.href))?.learn.find((l) => l.label === "Practise");
  const practise = near?.href ?? PRACTISE.find(([rx]) => rx.test(own))?.[1] ?? (home ? undefined : PART.find(([rx]) => rx.test(name))?.[1]), read = chapter?.href ?? (home && `/notes/${home.slug}`);
  return [...(read ? [{ label: "Read", href: read }] : []), ...(practise ? [{ label: "Practise", href: practise }] : []), { label: "Test yourself", href: `/exams?tab=self&subject=${encodeURIComponent(own)}` }];
}
