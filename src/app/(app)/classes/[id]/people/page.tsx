import type { Metadata } from "next";
import { AddStudent } from "@/components/class-forms";
import { ActionButton, CopyButton } from "@/components/client";
import { FollowButton } from "@/components/community";
import Link from "@/components/link";
import { PraiseStudentButton } from "@/components/praise-class";
import { Avatar, Badge, Empty, Panel, Section } from "@/components/ui";
import { plural } from "@/lib/format";
import { Member, User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { MemberDoc, UserDoc } from "@/lib/types";
import { leaveClass, removeStudent } from "@/server/actions/classes";
import { classForPage } from "@/server/classes";
import { activePraisesForClass } from "@/server/praise";
export const metadata: Metadata = { title: "People" };
export default async function People({ params }: PageProps<"/classes/[id]/people">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach, looking } = await classForPage(id, user, true), reads = canTeach || looking;
  const [teacher, students, me, praises] = await Promise.all([
    User.findById(batch.teacherId).select("name email photo").lean<UserDoc>(),
    User.find({ _id: { $in: batch.students } }).select("name email rollNumber photo").sort({ name: 1 }).lean<UserDoc[]>(),
    Member.findById(user.id).select("following").lean<MemberDoc>(),
    activePraisesForClass(id, user.id),
  ]);
  const followed = new Set((me?.following ?? []).map(String));
  const praiseByStudent = new Map(praises.map((p) => [p.studentId, p]));
  return (
    <div className="space-y-10">
      <Section title="Teacher"><Panel className="flex items-center gap-4 p-5 sm:max-w-md"><Avatar name={teacher?.name ?? "?"} photo={teacher?.photo} className="size-14 text-lg" /><div className="min-w-0 flex-1"><p className="truncate text-lg font-semibold">{teacher ? <Link href={`/community/people/${teacher._id}`} className="tap hover:text-brand-strong hover:underline">{teacher.name}</Link> : "Teacher left"}</p><p className="text-muted">Class teacher</p></div>{teacher && String(teacher._id) !== user.id && <FollowButton id={String(teacher._id)} on={followed.has(String(teacher._id))} quiet />}</Panel></Section>
      <Section title={plural(students.length, "student")} end={canTeach && <AddStudent id={id} />}>
        {students.length ? <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{students.map((s) => { const sid = String(s._id), isMe = sid === user.id, activePraise = praiseByStudent.get(sid); return <li key={sid}><Panel className={`flex min-h-18 items-center gap-3 p-4 ${activePraise ? "border-amber-300/80 bg-amber-50/30 dark:border-amber-500/35 dark:bg-amber-950/15" : ""}`}><Link href={`/community/people/${sid}`} tabIndex={-1} aria-hidden><Avatar name={s.name} photo={s.photo} className={`size-11 text-base ${activePraise ? "ring-2 ring-amber-300" : ""}`} /></Link><div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-1.5 font-medium"><Link href={reads ? `/classes/${id}/people/${sid}` : `/community/people/${sid}`} className="tap truncate hover:text-brand-strong hover:underline">{s.name}</Link>{isMe && <span className="font-normal text-muted"> (you)</span>}{activePraise && !canTeach && <Badge tone="warn">Praised</Badge>}</p>{reads && <p className="truncate text-sm text-muted">{s.email}</p>}{activePraise?.comment && <p className="mt-0.5 line-clamp-1 text-xs text-amber-800 dark:text-amber-300">&ldquo;{activePraise.comment}&rdquo;</p>}{reads && <Link href={`/classes/${id}/people/${sid}`} className="tap inline-flex min-h-8 items-center text-sm font-medium text-brand-strong hover:underline">See report<span className="sr-only"> of {s.name}</span></Link>}</div><div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">{canTeach && <PraiseStudentButton classId={id} student={{ id: sid, name: s.name, photo: s.photo }} activePraise={activePraise} />}{!isMe && <FollowButton id={sid} on={followed.has(sid)} quiet />}{canTeach && <ActionButton size="sm" variant="quiet" action={removeStudent.bind(null, { id, studentId: sid })} confirm={{ title: `Remove ${s.name}?`, body: "They lose access to this class. Their marks and submissions are kept.", cta: "Remove student" }}>Remove</ActionButton>}</div></Panel></li>; })}</ul>
          : <Empty title="No students yet" action={canTeach && <CopyButton text={batch.code} label={`Copy code ${batch.code}`} />}>{canTeach ? "Share the class code. Students enter it after signing in." : ""}</Empty>}</Section>
      {!reads && <ActionButton variant="danger" goTo="/classes" action={leaveClass.bind(null, { id })} confirm={{ title: "Leave this class?", body: "You'll need the class code to come back.", cta: "Leave class" }}>Leave class</ActionButton>}
    </div>
  );
}
