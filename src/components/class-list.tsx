import Link from "./link";
import { plural } from "@/lib/format";
import type { ClassCard } from "@/server/classes";
import { Badge, LiveDot } from "./ui";

/** Each class keeps its own band colour everywhere, so students find it by colour as well as name. */
const BANDS = ["bg-[#4f46e5]", "bg-[#0284c7]", "bg-[#d97706]", "bg-[#059669]", "bg-[#db2777]", "bg-[#9061f9]"];
export const bandOf = (id: string) => BANDS[parseInt(id.slice(-4), 16) % BANDS.length]!;

export function ClassList({ classes, showTeacher }: { classes: ClassCard[]; showTeacher: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((c) => (
        <li key={c.id}><Link href={c.live ? `/classes/${c.id}/live` : `/classes/${c.id}`} className="flex h-full overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand">
          <span aria-hidden className={`w-2.5 shrink-0 ${bandOf(c.id)}`} />
          <span className="flex min-w-0 flex-1 flex-col p-5">
            <span className="flex items-start justify-between gap-2"><span className="text-lg leading-snug font-semibold [font-stretch:110%]">{c.name}</span>{c.live && <Badge tone="danger"><LiveDot />Live</Badge>}</span>
            <span className="mt-1 text-muted">{[c.section, c.subject !== c.name && c.subject].filter(Boolean).join(", ") || (showTeacher ? c.teacher : "No section set")}</span>
            <span className="mt-auto pt-5 text-sm text-muted">{showTeacher ? c.teacher : plural(c.students, "student")}</span>
          </span>
        </Link></li>
      ))}
    </ul>
  );
}
