import type { Metadata } from "next";
import { AddStudent } from "@/components/class-forms";
import { ActionButton, CopyButton } from "@/components/client";
import Link from "@/components/link";
import { Avatar, Empty, Panel, Section } from "@/components/ui";
import { plural } from "@/lib/format";
import { User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { UserDoc } from "@/lib/types";
import { leaveClass, removeStudent } from "@/server/actions/classes";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "People" };
export default async function People({ params }: PageProps<"/classes/[id]/people">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const [teacher, students] = await Promise.all([User.findById(batch.teacherId).select("name email photo").lean<UserDoc>(), User.find({ _id: { $in: batch.students } }).select("name email rollNumber photo").sort({ name: 1 }).lean<UserDoc[]>()]);
  return (
    <div className="space-y-10">
      <Section title="Teacher"><Panel className="flex items-center gap-4 p-5 sm:max-w-sm"><Avatar name={teacher?.name ?? "?"} photo={teacher?.photo} className="size-14 text-lg" /><div className="min-w-0"><p className="truncate text-lg font-semibold">{teacher?.name ?? "Teacher left"}</p><p className="text-muted">Class teacher</p></div></Panel></Section>
      <Section title={plural(students.length, "student")} end={canTeach && <AddStudent id={id} />}>
        {students.length ? <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{students.map((s) => <li key={String(s._id)}><Panel className="flex min-h-18 items-center gap-3 p-4"><Avatar name={s.name} photo={s.photo} className="size-11 text-base" /><div className="min-w-0 flex-1"><p className="truncate font-medium">{canTeach ? <Link href={`/classes/${id}/people/${s._id}`} className="hover:text-brand-strong hover:underline">{s.name}</Link> : s.name}{String(s._id) === user.id && <span className="font-normal text-muted"> (you)</span>}</p>{canTeach && <p className="truncate text-sm text-muted">{s.email}</p>}{canTeach && <Link href={`/classes/${id}/people/${s._id}`} className="inline-flex min-h-8 items-center text-sm font-medium text-brand-strong hover:underline">See report<span className="sr-only"> of {s.name}</span></Link>}</div>{canTeach && <ActionButton size="sm" variant="quiet" action={removeStudent.bind(null, { id, studentId: String(s._id) })} confirm={{ title: `Remove ${s.name}?`, body: "They lose access to this class. Their marks and submissions are kept.", cta: "Remove student" }}>Remove</ActionButton>}</Panel></li>)}</ul>
          : <Empty title="No students yet" action={canTeach && <CopyButton text={batch.code} label={`Copy code ${batch.code}`} />}>{canTeach ? "Share the class code. Students enter it after signing in." : ""}</Empty>}</Section>
      {!canTeach && <ActionButton variant="danger" goTo="/classes" action={leaveClass.bind(null, { id })} confirm={{ title: "Leave this class?", body: "You'll need the class code to come back.", cta: "Leave class" }}>Leave class</ActionButton>}
    </div>
  );
}
