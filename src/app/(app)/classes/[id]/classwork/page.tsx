import type { Metadata } from "next";
import { ClassworkEditor } from "@/components/classwork-forms";
import { CourseHomeworkModal } from "@/components/course-homework";
import { ArrowRight } from "@/components/icons";
import { NotebookAssignmentModal } from "@/components/notebook-gallery";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, DateTile, Empty, LinkButton, List, Meter, Panel, Row, Section } from "@/components/ui";
import { KINDS, kindOf, WorkArt, type Kind } from "@/components/work-art";
import { dueIn, fmtDateTime, fmtDay, isPast, plural } from "@/lib/format";
import { Classwork, Exam, Submission } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { ClassworkDoc, ExamDoc, SubmissionDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { courseDoneIn } from "@/server/course-homework";
import { doneIn } from "@/server/homework";
import { syllabusOf } from "@/server/syllabus";
export const metadata: Metadata = { title: "Homeworks & Assignments" };

/** One thing a teacher can give. The whole tile opens its form. */
const tile = (kind: Kind, title: string, about: string) => (
  <button type="button" className="group flex h-full flex-col items-start rounded-2xl border border-line bg-surface p-4 text-left transition-[border-color,box-shadow] duration-200 hover:border-brand hover:shadow-[0_8px_28px_rgb(67_56_202/0.10)] sm:p-5">
    <WorkArt kind={kind} className="size-14 transition-transform duration-300 ease-out group-hover:-translate-y-1 sm:size-16" /><span className="mt-3 font-semibold group-hover:text-brand-strong">{title}</span><span className="mt-0.5 text-sm text-muted">{about}</span>
  </button>
);

export default async function ClassworkPage({ params }: PageProps<"/classes/[id]/classwork">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const [work, exams, subs] = await Promise.all([
    Classwork.find({ batch: id, ...(canTeach ? {} : { status: "published" }) }).sort({ createdAt: -1 }).lean<ClassworkDoc[]>(),
    Exam.find({ batches: id, ...(canTeach ? {} : { status: { $ne: "draft" } }) }).sort({ startDate: -1 }).lean<ExamDoc[]>(),
    Submission.find({ batch: id, ...(canTeach ? { status: { $ne: "draft" } } : { student: user.id }) }).select("classwork student status grade").lean<SubmissionDoc[]>(),
  ]);
  const homework = canTeach ? [] : work.filter((w) => w.practice?.length);
  const [solved, courseDone] = await Promise.all([
    homework.length ? doneIn(homework, user.id) : Promise.resolve(new Map<string, { done: number; total: number }>()),
    canTeach ? Promise.resolve(new Map<string, { done: number; total: number; percent: number; all: boolean; late: boolean }>()) : courseDoneIn(work, user.id),
  ]);
  const topics = [...new Set(work.map((w) => w.topic).filter(Boolean))], here = new Set(batch.students.map(String));
  const row = (w: ClassworkDoc, end: React.ReactNode, sub: (string | null | false)[]) => <Row key={String(w._id)} href={`/classes/${id}/classwork/${w._id}`} title={w.title} end={end} sub={[KINDS[kindOf(w)][0], ...sub].filter(Boolean).join(" · ")} lead={<WorkArt kind={kindOf(w)} />} />;
  const examList = exams.length > 0 && <Section title="Exams and quizzes"><List>{exams.map((e) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`${fmtDateTime(e.startDate)}, ${e.duration} minutes`} end={e.status === "draft" && <Badge>Draft</Badge>} />)}</List></Section>;

  if (canTeach) {
    const handed = (w: ClassworkDoc) => subs.filter((s) => String(s.classwork) === String(w._id) && here.has(String(s.student))), toMark = (w: ClassworkDoc) => handed(w).filter((s) => s.status === "turned_in").length;
    const waiting = work.filter(toMark), total = waiting.reduce((n, w) => n + toMark(w), 0);
    const end = (w: ClassworkDoc) => {
      if (w.status === "draft") return <Badge>Draft</Badge>;
      if (w.type === "material" || !here.size) return null;
      const n = handed(w).length, m = toMark(w), said = `${n} of ${here.size} ${w.practice?.length || w.courseId ? "finished" : "turned in"}`;
      return <span className="flex w-32 flex-col gap-1.5 text-sm text-muted sm:w-40"><span className="num flex justify-between gap-2"><span>{n} of {here.size}</span>{m > 0 && <span className="font-medium text-gold">{m} to mark</span>}</span><Meter value={(n / here.size) * 100} label={said} /></span>;
    };
    const chapters = ((await syllabusOf([{ id, subjectId: batch.subjectId }])).get(id)?.parts ?? []).filter((p) => p.topics.length).map((p) => ({ title: p.title, topics: p.topics.map((t) => t.title) }));
    const groups = ["", ...topics].map((t) => [t, work.filter((w) => (w.topic || "") === t)] as const).filter(([, g]) => g.length);
    return (
      <div className="space-y-8 sm:space-y-10">
        <section aria-labelledby="give"><h2 id="give" className="mb-4">Give the class something to do</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <ClassworkEditor homework classId={id} topics={topics} trigger={tile("practice", "Homework", "Pick questions from Practice. You see who solved what.")} />
            <ClassworkEditor notes={user.role === "admin"} classId={id} topics={topics} trigger={tile("assignment", "Assignment", "Write your own, or set a coding problem.")} />
            <CourseHomeworkModal classId={id} topics={topics} trigger={tile("course", "Course", "Students finish the lessons. You see how far they are.")} />
            <NotebookAssignmentModal classId={id} topics={topics} chapters={chapters} trigger={tile("notebook", "Notebook", "Written notes. Pick a template or a syllabus chapter.")} />
          </div>
        </section>
        {total > 0 && <Panel className="flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
          <span aria-hidden className="size-16 shrink-0 [&>svg]:size-full"><RoadArt name="cup" /></span>
          <div className="min-w-0 flex-1 basis-56"><h2 className="text-xl">{plural(total, "answer")} to mark</h2><p className="text-muted">Get some chai and start with {waiting.at(-1)!.title}.</p></div>
          <LinkButton href={`/classes/${id}/classwork/${waiting.at(-1)!._id}`} className="max-sm:w-full">Start marking<ArrowRight aria-hidden /></LinkButton>
        </Panel>}
        {groups.map(([topic, items]) => <Section key={topic} title={topic || (topics.length ? "Everything else" : "Given to this class")}><List>{items.map((w) => row(w, end(w), [w.dueAt ? dueIn(w.dueAt) : `Posted ${fmtDay(w.createdAt)}`]))}</List></Section>)}
        {examList}
        {!work.length && <Empty title="Nothing given yet">Pick one of the four above. Students see it here as soon as you give it.</Empty>}
      </div>
    );
  }

  const own = new Map(subs.map((s) => [String(s.classwork), s]));
  const state = (w: ClassworkDoc) => {
    const s = own.get(String(w._id)), course = courseDone.get(String(w._id)), mine = solved.get(String(w._id)), late = isPast(w.dueAt);
    if (s?.status === "returned") return { done: true, end: <Badge tone="brand">{s.grade !== null ? `${s.grade}${w.points ? `/${w.points}` : ""}` : "Checked"}</Badge> };
    if (s?.status === "turned_in") return { done: true, end: <Badge tone="brand">Turned in</Badge> };
    const p = course ? { ...course, what: "lessons" } : mine && mine.total ? { ...mine, what: "solved" } : null;
    if (p && p.total > 0 && p.done >= p.total) return { done: true, end: <Badge tone="brand">Finished</Badge> };
    const closed = late && !w.allowLate;
    if (p) return { done: false, closed, end: <span className="flex w-28 flex-col gap-1.5 text-sm text-muted sm:w-36"><span className="num">{p.done} of {p.total} {p.what}</span><Meter value={(p.done / p.total) * 100} tone={late ? "danger" : "brand"} label={`${p.done} of ${p.total} ${p.what}`} /></span> };
    return { done: false, closed, end: late ? <Badge tone="danger">{closed ? "Missed" : "Late"}</Badge> : s ? <Badge tone="warn">Started</Badge> : <Badge tone="warn">To do</Badge> };
  };
  const tasks = work.filter((w) => w.type !== "material").map((w) => ({ w, ...state(w) })), notes = work.filter((w) => w.type === "material");
  // What is due first comes first, and work without a date waits at the end.
  const todo = tasks.filter((t) => !t.done && !t.closed).sort((a, b) => (a.w.dueAt ? +new Date(a.w.dueAt) : Infinity) - (b.w.dueAt ? +new Date(b.w.dueAt) : Infinity) || 0), done = tasks.filter((t) => t.done), missed = tasks.filter((t) => t.closed), next = todo[0];
  const when = (w: ClassworkDoc) => [w.topic, w.dueAt ? dueIn(w.dueAt) : "No due date"];
  return (
    <div className="space-y-8 sm:space-y-10">
      {tasks.length > 0 && <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-7">
          <span aria-hidden className="size-20 shrink-0 sm:size-24 [&>svg]:size-full"><RoadArt name={next ? KINDS[kindOf(next.w)][1] : "cup"} /></span>
          {next ? <><div className="min-w-0 flex-1 basis-56"><p className={isPast(next.w.dueAt) ? "font-medium text-danger" : "text-muted"}>{next.w.dueAt ? dueIn(next.w.dueAt) : "No hurry on this one"}</p><h2 className="mt-0.5 text-2xl break-words">{next.w.title}</h2><p className="mt-1 text-muted">{isPast(next.w.dueAt) ? "It's late, but it still counts." : todo.length > 1 ? `Start here. ${plural(todo.length - 1, "more thing")} after this.` : "Just this one, then you're free."}</p></div><LinkButton href={`/classes/${id}/classwork/${next.w._id}`} className="max-sm:w-full">{own.has(String(next.w._id)) || (solved.get(String(next.w._id))?.done ?? courseDone.get(String(next.w._id))?.done) ? "Continue" : "Start"}<ArrowRight aria-hidden /></LinkButton></>
            : <div className="min-w-0 flex-1 basis-56"><h2 className="text-2xl">Nothing left to do</h2><p className="mt-1 text-muted">Everything that&rsquo;s open is handed in. Go have some chai.</p></div>}
        </div>
        <Meter value={(done.length / tasks.length) * 100} label={`${done.length} of ${tasks.length} done`} />
        <p className="num px-5 py-3 text-sm text-muted sm:px-7">{done.length} of {tasks.length} done{missed.length > 0 && `, ${missed.length} missed`}</p>
      </Panel>}
      {todo.length > 0 && <Section title="To do"><List>{todo.map((t) => row(t.w, t.end, when(t.w)))}</List></Section>}
      {done.length > 0 && <Section title="Done"><List>{done.map((t) => row(t.w, t.end, [t.w.topic]))}</List></Section>}
      {missed.length > 0 && <Section title="Missed"><p className="-mt-2 mb-4 text-muted">These are closed. If you still want to do one, ask your teacher.</p><List>{missed.map((t) => row(t.w, t.end, when(t.w)))}</List></Section>}
      {notes.length > 0 && <Section title="Study material"><List>{notes.map((w) => row(w, null, [w.topic, `Posted ${fmtDay(w.createdAt)}`]))}</List></Section>}
      {examList}
      {!work.length && !exams.length && <Empty title="No homework yet">When your teacher gives something, it appears here. Until then, enjoy the quiet.</Empty>}
    </div>
  );
}
