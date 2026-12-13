import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { LangMark } from "@/components/lab-bits";
import { Avatar, Empty, Section } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { langOf, spent } from "@/lib/labs";
import { requirePageUser } from "@/lib/session";
import { classPrograms } from "@/server/class-labs";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Students' programs" };

/** For the class teacher: every program each student has saved in Labs. Reached from the Live class tab; code being written now is in the live class itself. */
export default async function ClassLabs({ params }: PageProps<"/classes/[id]/labs">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  if (!canTeach) notFound();
  const students = await classPrograms(batch);
  const total = students.reduce((n, s) => n + s.programs.length, 0);
  return (
    <div>
      <Link href={`/classes/${id}/live`} className="mb-2 inline-flex min-h-11 items-center font-medium text-brand-strong max-lg:hidden">Back to Live class</Link>
      <Section title="Students’ saved programs" end={<span className="shrink-0 text-muted">{plural(total, "program")}</span>}>
        {students.length ? <ul className="space-y-3">{students.map((s) => (
          <li key={s.id}><details className="group rounded-2xl border border-line bg-surface" open={students.length <= 3}>
            <summary className="flex min-h-16 items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <Avatar name={s.name} photo={s.photo} className="size-10 text-sm" /><span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
              <span className="text-sm text-muted">{s.programs.length ? plural(s.programs.length, "program") : "No programs yet"}</span>
            </summary>
            {s.programs.length > 0 && <ul className="border-t border-line">{s.programs.map((p) => (
              <li key={p.id} className="border-b border-line last:border-0"><Link href={`/classes/${id}/labs/${s.id}/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sunken">
                <LangMark lang={p.lang} className="size-9 text-sm" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.title}</span><span className="block text-sm text-muted">{langOf(p.lang)?.name}, {spent(p.seconds)}, {plural(p.runs, "run")}</span></span>
                <span className="text-sm whitespace-nowrap text-muted max-sm:hidden">{fmtDateTime(p.at)}</span>
              </Link></li>
            ))}</ul>}
          </details></li>
        ))}</ul> : <Empty title="No students yet">Their programs show up here once they join your class.</Empty>}
      </Section>
    </div>
  );
}
