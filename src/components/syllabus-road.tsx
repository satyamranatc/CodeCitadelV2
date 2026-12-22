import type { SyllabusLink, SyllabusPart } from "@/lib/syllabus";
import type { ClassSyllabus } from "@/server/syllabus";
import { Check } from "./icons";
import Link from "./link";
import { cx, LinkButton, Panel, Ring } from "./ui";

/** Read, practise and test, the same three beside every part of a syllabus. */
export const PartLinks = ({ links, title }: { links: SyllabusLink[]; title: string }) => links.length > 0 && <p className="flex flex-wrap gap-2">{links.map((l) => <LinkButton key={l.href} href={l.href} size="sm" variant="secondary" aria-label={`${l.label}: ${title}`}>{l.label}</LinkButton>)}</p>;

/** The syllabus of one class as a road. It is the same list the class page shows, never a second one. */
export function SyllabusRoad({ syllabus: s, className }: { syllabus: ClassSyllabus; className: string }) {
  const here = s.parts.findIndex((p) => p.done < p.topics.length);
  return (
    <section>
      <div className="mb-6 flex items-center gap-5"><Ring value={s.total ? (s.done / s.total) * 100 : 0} className="size-20 text-lg" /><div className="min-w-0"><h2>{s.name}</h2><p className="text-muted">{s.done} of {s.total} topics done. <Link href={`/classes/${s.classId}/syllabus`} className="font-medium text-brand-strong underline underline-offset-4">{className}</Link></p></div></div>
      <ol className="relative space-y-3 before:absolute before:inset-y-6 before:left-5 before:w-0.5 before:bg-line">{s.parts.map((p, i) => <Part key={`${p.title}${i}`} part={p} no={i + 1} here={i === here} />)}</ol>
    </section>
  );
}
function Part({ part: p, no, here }: { part: SyllabusPart; no: number; here: boolean }) {
  const full = p.done === p.topics.length;
  return (
    <li className="relative pl-14">
      <span aria-hidden className={cx("num absolute top-2.5 left-0 grid size-10 place-items-center rounded-full border-2 font-semibold", full ? "border-brand bg-brand text-on-brand" : here ? "border-brand bg-surface text-brand-strong" : "border-line bg-surface text-muted")}>{full ? <Check className="size-5" /> : no}</span>
      <Panel className={cx("overflow-hidden", here && "border-brand/50")}><details open={here}>
        <summary className="flex min-h-15 items-center gap-4 px-5 py-3"><span className="min-w-0 flex-1 leading-snug"><span className="block font-medium">{p.title}</span>{here && <span className="text-sm font-medium text-brand-strong">You are here</span>}</span><span className="num shrink-0 text-sm text-muted">{p.done} of {p.topics.length}</span></summary>
        <div className="space-y-4 border-t border-line px-5 py-4">{p.about && <p className="text-muted">{p.about}</p>}
          <ul className="space-y-1.5">{p.topics.map((t, i) => <li key={`${t.title}${i}`} className="flex gap-2.5"><span aria-hidden className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", t.done ? "bg-brand text-on-brand" : "border-2 border-line")}>{t.done && <Check className="size-3.5" />}</span><span>{t.title}{t.done && <span className="sr-only">, done</span>}</span></li>)}</ul>
          <PartLinks links={p.links} title={p.title} /></div>
      </details></Panel>
    </li>
  );
}
