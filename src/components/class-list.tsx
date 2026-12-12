import { Users } from "lucide-react";
import Link from "./link";
import { plural } from "@/lib/format";
import type { ClassCard } from "@/server/classes";
import { Cover } from "./cover";
import { Avatar, LiveDot } from "./ui";

export function ClassList({ classes, showTeacher }: { classes: ClassCard[]; showTeacher: boolean }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((c) => (
        <li key={c.id}><Link href={c.live ? `/classes/${c.id}/live` : `/classes/${c.id}`} className="lift flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
          <Cover id={c.id} className="flex min-h-32 flex-col justify-between p-5">
            <span className="flex min-h-6 justify-end">{c.live && <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-sm font-semibold text-[#be123c]"><LiveDot />Live now</span>}</span>
            <span className="max-w-[85%] text-xl leading-tight font-semibold break-words [font-stretch:114%]">{c.name}</span>
          </Cover>
          <span className="flex flex-1 items-center gap-3 px-5 py-4">
            {showTeacher && <Avatar name={c.teacher} />}
            <span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium">{showTeacher ? c.teacher : c.subject || "No subject set"}</span><span className="block truncate text-sm text-muted">{[showTeacher && c.subject !== c.name && c.subject, c.section, c.room && `Room ${c.room}`].filter(Boolean).join(", ") || (showTeacher ? "Class" : "No section set")}</span></span>
            <span className="num flex items-center gap-1.5 text-sm text-muted" title={plural(c.students, "student")}><Users className="size-4" aria-hidden />{c.students}<span className="sr-only"> students</span></span>
          </span>
        </Link></li>
      ))}
    </ul>
  );
}
