import { BookOpen, ClipboardList, Code2, Dumbbell, Play, Sparkle } from "@/components/icons";
import type { Metadata } from "next";
import { ClassworkEditor } from "@/components/classwork-forms";
import { CourseHomeworkModal } from "@/components/course-homework";
import { NotebookAssignmentModal } from "@/components/notebook-ui";
import { Badge, Button, DateTile, Empty, List, Row, Section } from "@/components/ui";
import { fmtDateTime, isPast } from "@/lib/format";
import { Classwork, Exam, Submission } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { ClassworkDoc, ExamDoc, SubmissionDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { courseDoneIn } from "@/server/course-homework";
import { doneIn } from "@/server/homework";
export const metadata: Metadata = { title: "Homeworks & Assignments" };

export default async function ClassworkPage({ params }: PageProps<"/classes/[id]/classwork">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const [work, exams, subs] = await Promise.all([
    Classwork.find({ batch: id, ...(canTeach ? {} : { status: "published" }) }).sort({ createdAt: -1 }).lean<ClassworkDoc[]>(),
    Exam.find({ batches: id, ...(canTeach ? {} : { status: { $ne: "draft" } }) }).sort({ startDate: -1 }).lean<ExamDoc[]>(),
    Submission.find({ batch: id, ...(canTeach ? { status: { $ne: "draft" } } : { student: user.id }) }).select("classwork status grade").lean<SubmissionDoc[]>(),
  ]);
  const homework = canTeach ? [] : work.filter((w) => w.practice?.length);
  const [solved, courseDone] = await Promise.all([
    homework.length ? doneIn(homework, user.id) : Promise.resolve(new Map<string, { done: number; total: number }>()),
    canTeach ? Promise.resolve(new Map<string, { done: number; total: number; percent: number; all: boolean; late: boolean }>()) : courseDoneIn(work, user.id),
  ]);
  const topics = [...new Set(work.map((w) => w.topic).filter(Boolean))];
  const groups: [string, ClassworkDoc[]][] = [["", work.filter((w) => !w.topic)], ...topics.map((t) => [t, work.filter((w) => w.topic === t)] as [string, ClassworkDoc[]])];
  const status = (w: ClassworkDoc) => {
    if (w.status === "draft") return <Badge>Draft</Badge>;
    if (w.type === "material") return null;
    const own = subs.filter((s) => String(s.classwork) === String(w._id));
    if (canTeach) return <span className="num text-sm text-muted">{own.length} of {batch.students.length}<span className="max-sm:block">{w.practice?.length || w.courseId ? " finished" : " turned in"}</span></span>;
    const s = own[0];
    if (s?.status === "returned") return <Badge tone="brand">{s.grade !== null ? `${s.grade}/${w.points}` : "Returned"}</Badge>;
    if (s?.status === "turned_in") return <Badge tone="brand">Turned in</Badge>;
    const courseProg = courseDone.get(String(w._id));
    if (courseProg) return <Badge tone={courseProg.all ? "brand" : isPast(w.dueAt) ? "danger" : "warn"}>{courseProg.all ? "Finished" : `${courseProg.done} of ${courseProg.total} lessons`}</Badge>;
    const mine = solved.get(String(w._id));
    if (mine) return <Badge tone={isPast(w.dueAt) ? "danger" : "warn"}>{mine.done} of {mine.total} solved</Badge>;
    return isPast(w.dueAt) ? <Badge tone="danger">Missing</Badge> : <Badge tone="warn">To do</Badge>;
  };
  return (
    <div className="space-y-7 sm:space-y-10">
      {canTeach && (
        <div className="flex flex-wrap justify-end gap-2 *:max-sm:flex-1">
          <NotebookAssignmentModal
            classId={id}
            topics={topics}
            trigger={<Button variant="secondary"><Sparkle className="size-4" aria-hidden />Template Gallery</Button>}
          />
          <CourseHomeworkModal
            classId={id}
            topics={topics}
            trigger={<Button variant="secondary"><Play className="size-4" aria-hidden />Assign course</Button>}
          />
          <ClassworkEditor
            homework
            classId={id}
            topics={topics}
            trigger={<Button variant="secondary"><Dumbbell aria-hidden />Give homework</Button>}
          />
          <ClassworkEditor
            notes={user.role === "admin"}
            classId={id}
            topics={topics}
            trigger={<Button>Add assignment</Button>}
          />
        </div>
      )}
      {groups.filter(([, g]) => g.length).map(([topic, items]) => (
        <Section key={topic} title={topic || "Homeworks & Assignments"}><List>{items.map((w) => (
          <Row
            key={String(w._id)}
            href={`/classes/${id}/classwork/${w._id}`}
            title={w.title}
            end={status(w)}
            sub={[
              w.courseId ? "Course homework · Auto-tracked" : w.notebook ? `Notebook · ${w.notebook.topics?.length ? `${w.notebook.topics.length} topics` : "AI evaluated"}` : null,
              w.dueAt ? `Due ${fmtDateTime(w.dueAt)}` : `Posted ${fmtDateTime(w.createdAt)}`,
            ].filter(Boolean).join(" · ")}
            lead={
              <span className={w.notebook ? "grid size-12 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold" : "grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"}>
                {w.courseId ? (
                  <Play className="size-5" aria-label="Course homework" />
                ) : w.notebook ? (
                  <Sparkle className="size-5" aria-label="Notebook assignment" />
                ) : w.practice?.length ? (
                  <Dumbbell className="size-5" aria-label="Homework from Practice" />
                ) : w.code ? (
                  <Code2 className="size-5" aria-label="Coding problem" />
                ) : w.type === "material" ? (
                  <BookOpen className="size-5" aria-label="Study material" />
                ) : (
                  <ClipboardList className="size-5" aria-label="Assignment" />
                )}
              </span>
            }
          />
        ))}</List></Section>
      ))}
      {exams.length > 0 && <Section title="Exams and quizzes"><List>{exams.map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`${fmtDateTime(e.startDate)}, ${e.duration} minutes`} end={e.status === "draft" && <Badge>Draft</Badge>} />)}</List></Section>}
      {!work.length && !exams.length && <Empty title="No homeworks or assignments yet">{canTeach ? "Assign a Course, pick a Notebook from the Template Gallery, give homework from Practice, or create an assignment." : "Homeworks, course tasks, notebook assignments, and study material will appear here."}</Empty>}
    </div>
  );
}
