import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/client";
import Link from "@/components/link";
import { LangMark } from "@/components/lab-bits";
import { Avatar, Panel } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { langOf, spent } from "@/lib/labs";
import { requirePageUser } from "@/lib/session";
import { studentProgram } from "@/server/class-labs";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Student's program" };

/** One student's program, read-only, for their class teacher. */
export default async function StudentProgram({ params }: PageProps<"/classes/[id]/labs/[student]/[lab]">) {
  const user = await requirePageUser();
  const { id, student, lab } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  if (!canTeach) notFound();
  const p = await studentProgram(batch, student, lab);
  if (!p) notFound();
  return (
    <div>
      <Link href={`/classes/${id}/labs`} className="inline-flex min-h-11 items-center font-medium text-brand-strong max-lg:hidden">Back to saved programs</Link>
      <Panel className="mt-2 flex flex-wrap items-center gap-4 p-5">
        <LangMark lang={p.lang} />
        <div className="min-w-0 flex-1"><h2 className="truncate">{p.title}</h2><p className="mt-1 flex flex-wrap items-center gap-x-2 text-muted"><Avatar name={p.student.name} photo={p.student.photo} className="size-6 text-[0.625rem]" />{p.student.name}, {langOf(p.lang)?.name}, {spent(p.seconds)}, {plural(p.runs, "run")}, saved {fmtDateTime(p.at)}</p></div>
      </Panel>
      {p.task && <p className="prose-text mt-4 rounded-xl bg-brand-soft px-4 py-3"><span className="font-medium text-brand-strong">Task: </span>{p.task}</p>}
      <div className="mt-6 space-y-6">{p.files.map((f) => (
        <section key={f.name}><div className="mb-2 flex items-center justify-between gap-3"><h3 className="font-mono text-base">{f.name}</h3><CopyButton text={f.content} label="Copy code" /></div><pre className="code-block">{f.content || " "}</pre></section>
      ))}</div>
    </div>
  );
}
