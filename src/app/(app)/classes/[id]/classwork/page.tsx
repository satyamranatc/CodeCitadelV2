import { BookOpen, ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { ClassworkEditor } from "@/components/classwork-forms";
import { Badge, Button, Empty, Panel } from "@/components/ui";
import { fmtDateTime, isPast } from "@/lib/format";
import { Classwork, Exam, Submission } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { ClassworkDoc, ExamDoc, SubmissionDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Classwork" };

export default async function ClassworkPage({ params }: PageProps<"/classes/[id]/classwork">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const [work, exams, subs] = await Promise.all([
    Classwork.find({ batch: id, ...(canTeach ? {} : { status: "published" }) }).sort({ createdAt: -1 }).lean<ClassworkDoc[]>(),
    Exam.find({ batches: id, ...(canTeach ? {} : { status: { $ne: "draft" } }) }).sort({ startDate: -1 }).lean<ExamDoc[]>(),
    Submission.find({ batch: id, ...(canTeach ? { status: { $ne: "draft" } } : { student: user.id }) }).select("classwork status grade").lean<SubmissionDoc[]>(),
  ]);
  const topics = [...new Set(work.map((w) => w.topic).filter(Boolean))];
  const groups: [string, ClassworkDoc[]][] = [["", work.filter((w) => !w.topic)], ...topics.map((t) => [t, work.filter((w) => w.topic === t)] as [string, ClassworkDoc[]])];
  const status = (w: ClassworkDoc) => {
    if (w.status === "draft") return <Badge>Draft</Badge>;
    if (w.type === "material") return null;
    const own = subs.filter((s) => String(s.classwork) === String(w._id));
    if (canTeach) return <span className="num text-sm text-muted">{own.length} of {batch.students.length} turned in</span>;
    const s = own[0];
    if (s?.status === "returned") return <Badge tone="brand">{s.grade !== null ? `${s.grade}/${w.points}` : "Returned"}</Badge>;
    if (s?.status === "turned_in") return <Badge tone="brand">Turned in</Badge>;
    return isPast(w.dueAt) ? <Badge tone="danger">Missing</Badge> : <Badge tone="warn">To do</Badge>;
  };
  return (
    <div className="space-y-10">
      {canTeach && <ClassworkEditor classId={id} topics={topics} trigger={<Button>Add classwork</Button>} />}
      {groups.filter(([, g]) => g.length).map(([topic, items]) => (
        <section key={topic}>{topic && <h2 className="mb-3">{topic}</h2>}<Panel><ul>{items.map((w) => (
          <li key={String(w._id)} className="border-t border-line first:border-0"><Link href={`/classes/${id}/classwork/${w._id}`} className="flex min-h-18 items-center gap-4 px-5 py-3 hover:bg-sunken">{w.type === "material" ? <BookOpen className="size-5 shrink-0 text-brand" aria-label="Study material" /> : <ClipboardList className="size-5 shrink-0 text-brand" aria-label="Assignment" />}<span className="min-w-0 flex-1"><span className="block font-medium break-words">{w.title}</span><span className="block text-sm text-muted">{w.dueAt ? `Due ${fmtDateTime(w.dueAt)}` : `Posted ${fmtDateTime(w.createdAt)}`}</span></span>{status(w)}</Link></li>
        ))}</ul></Panel></section>
      ))}
      {exams.length > 0 && <section><h2 className="mb-3">Exams and quizzes</h2><Panel><ul>{exams.map((e) => <li key={String(e._id)} className="border-t border-line first:border-0"><Link href={`/exams/${e._id}`} className="flex min-h-18 items-center justify-between gap-4 px-5 py-3 hover:bg-sunken"><span><span className="block font-medium">{e.title}</span><span className="block text-sm text-muted">{fmtDateTime(e.startDate)}, {e.duration} minutes</span></span>{e.status === "draft" && <Badge>Draft</Badge>}</Link></li>)}</ul></Panel></section>}
      {!work.length && !exams.length && <Empty title="No classwork yet">{canTeach ? "Add an assignment with a due date, or share study material." : "Assignments and study material will appear here."}</Empty>}
    </div>
  );
}
