import type { Metadata } from "next";
import { AddStudent } from "@/components/class-forms";
import { ActionButton, CopyButton } from "@/components/client";
import { Avatar, Empty, Panel } from "@/components/ui";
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
  const [teacher, students] = await Promise.all([User.findById(batch.teacherId).select("name email").lean<UserDoc>(), User.find({ _id: { $in: batch.students } }).select("name email rollNumber").sort({ name: 1 }).lean<UserDoc[]>()]);
  return (
    <div className="max-w-3xl space-y-10">
      <section><h2 className="mb-3">Teacher</h2><div className="flex items-center gap-3"><Avatar name={teacher?.name ?? "?"} /><span className="font-medium">{teacher?.name ?? "Teacher left"}</span></div></section>
      <section><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2>{plural(students.length, "student")}</h2>{canTeach && <AddStudent id={id} />}</div>
        {students.length ? <Panel><ul>{students.map((s) => <li key={String(s._id)} className="flex min-h-15 items-center gap-3 border-t border-line px-5 py-2 first:border-0"><Avatar name={s.name} /><div className="min-w-0 flex-1"><p className="truncate font-medium">{s.name}</p>{canTeach && <p className="truncate text-sm text-muted">{s.email}</p>}</div>{canTeach && <ActionButton size="sm" variant="quiet" action={removeStudent.bind(null, { id, studentId: String(s._id) })} confirm={{ title: `Remove ${s.name}?`, body: "They lose access to this class. Their marks and submissions are kept.", cta: "Remove student" }}>Remove</ActionButton>}</li>)}</ul></Panel>
          : <Empty title="No students yet" action={canTeach && <CopyButton text={batch.code} label={`Copy code ${batch.code}`} />}>{canTeach ? "Share the class code. Students enter it after signing in." : ""}</Empty>}</section>
      {!canTeach && <ActionButton variant="danger" goTo="/classes" action={leaveClass.bind(null, { id })} confirm={{ title: "Leave this class?", body: "You'll need the class code to come back.", cta: "Leave class" }}>Leave class</ActionButton>}
    </div>
  );
}
