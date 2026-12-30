import { Users } from "./icons";
import Link from "./link";
import { plural } from "@/lib/format";
import type { ClassCard } from "@/server/classes";
import { Cover } from "./cover";
import { Avatar, LiveDot, Meter } from "./ui";

export function ClassList({ classes, showTeacher }: { classes: ClassCard[]; showTeacher: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((c) => (
        <li key={c.id}><Link href={c.live ? `/classes/${c.id}/live` : `/classes/${c.id}`} className="lift flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
          <Cover id={c.id} className="flex min-h-32 flex-col justify-between p-5">
            <span className="flex min-h-6 items-center justify-between gap-2">
              {c.scheduleLabel ? (
                <span className={c.scheduleBucket === 0 ? "inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand-strong" : "inline-flex items-center rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs"}>
                  {c.scheduleLabel}
                </span>
              ) : <span />}
              {c.live && <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-sm font-semibold text-[#be123c]"><LiveDot />Live now</span>}
            </span>
            <span className="max-w-[85%] text-xl leading-tight font-semibold break-words [font-stretch:114%]">{c.name}</span>
          </Cover>
          <span className="flex flex-1 items-center gap-3 px-5 py-4">
            {showTeacher && <Avatar name={c.teacher} photo={c.teacherPhoto} />}
            <span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium">{showTeacher ? c.teacher : c.subject || "No subject set"}</span><span className="block truncate text-sm text-muted">{[showTeacher && c.subject !== c.name && c.subject, c.section, c.room && `Room ${c.room}`].filter(Boolean).join(", ") || (showTeacher ? "Class" : "No section set")}</span></span>
            <span className="num flex items-center gap-1.5 text-sm text-muted" title={plural(c.students, "student")}><Users className="size-4" aria-hidden />{c.students}<span className="sr-only"> students</span></span>
          </span>
          {c.plan && <span className="num block border-t border-line px-5 pt-3 pb-4"><span className="mb-2 flex justify-between gap-3 text-sm"><span className="truncate">{c.plan.next ? <><span className="text-muted">Next: </span>{c.plan.next}</> : "Syllabus complete"}</span><span className="shrink-0 text-muted">{c.plan.done} of {c.plan.total}</span></span><Meter value={(c.plan.done / Math.max(1, c.plan.total)) * 100} label={`${c.plan.done} of ${c.plan.total} classes done`} /></span>}
        </Link></li>
      ))}
    </ul>
  );
}
