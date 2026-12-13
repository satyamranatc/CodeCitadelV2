import { BookOpen, ClipboardList, Code2 } from "@/components/icons";
import type { Metadata } from "next";
import { ClassworkEditor } from "@/components/classwork-forms";
import { Badge, Button, DateTile, Empty, List, Row, Section } from "@/components/ui";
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
    if (canTeach) return <span className="num text-sm text-muted">{own.length} of {batch.students.length}<span className="max-sm:block"> turned in</span></span>;
    const s = own[0];
    if (s?.status === "returned") return <Badge tone="brand">{s.grade !== null ? `${s.grade}/${w.points}` : "Returned"}</Badge>;
    if (s?.status === "turned_in") return <Badge tone="brand">Turned in</Badge>;
    return isPast(w.dueAt) ? <Badge tone="danger">Missing</Badge> : <Badge tone="warn">To do</Badge>;
  };
  return (
    <div className="space-y-7 sm:space-y-10">
      {canTeach && <div className="flex justify-end *:max-sm:w-full"><ClassworkEditor classId={id} topics={topics} trigger={<Button>Add classwork</Button>} /></div>}
      {groups.filter(([, g]) => g.length).map(([topic, items]) => (
        <Section key={topic} title={topic || "Classwork"}><List>{items.map((w) => (
          <Row key={String(w._id)} href={`/classes/${id}/classwork/${w._id}`} title={w.title} end={status(w)} sub={w.dueAt ? `Due ${fmtDateTime(w.dueAt)}` : `Posted ${fmtDateTime(w.createdAt)}`}
            lead={<span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">{w.code ? <Code2 className="size-5" aria-label="Coding problem" /> : w.type === "material" ? <BookOpen className="size-5" aria-label="Study material" /> : <ClipboardList className="size-5" aria-label="Assignment" />}</span>} />
        ))}</List></Section>
      ))}
      {exams.length > 0 && <Section title="Exams and quizzes"><List>{exams.map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`${fmtDateTime(e.startDate)}, ${e.duration} minutes`} end={e.status === "draft" && <Badge>Draft</Badge>} />)}</List></Section>}
      {!work.length && !exams.length && <Empty title="No classwork yet">{canTeach ? "Add an assignment with a due date, or share study material." : "Assignments and study material will appear here."}</Empty>}
    </div>
  );
}
