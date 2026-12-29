import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { ManagementExams } from "@/components/management-dashboard";
import { RoadArt } from "@/components/roadmap-art";
import { SubjectCards, SubjectLevels, type LevelRow } from "@/components/self-practice";
import { ShareExamButton } from "@/components/share-exam";
import { Badge, buttonClass, Choices, DateTile, Empty, LinkButton, List, PageHeader, Row, Section, type Tone } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { effectiveCloseAt, examPhase, type ExamPhase } from "@/lib/exam-core";
import { fmtDateTime, plural } from "@/lib/format";
import { Attempt, Exam, Subject } from "@/lib/models";
import { can, isManagementRole, isStaffRole } from "@/lib/rbac";
import { sameSubject } from "@/lib/self-practice";
import { requirePageUser, type ReadyUser } from "@/lib/session";
import type { ExamDoc, SubjectDoc } from "@/lib/types";
import { examsForStudent } from "@/server/dashboard";
import { maybeCloseExams } from "@/server/exams";
import { reportRecent } from "@/server/feedback";
export const metadata: Metadata = { title: "Exams" };

const when = (e: ExamDoc, p: ExamPhase) => {
  const closeAt = effectiveCloseAt(e);
  if (p === "upcoming") return `Opens ${fmtDateTime(e.startDate)}`;
  if (p === "closed") return `Closed${closeAt ? ` ${fmtDateTime(closeAt)}` : ""}`;
  return closeAt ? `Closes ${fmtDateTime(closeAt)}` : "Draft";
};
interface Line { exam: ExamDoc; phase: ExamPhase; end: React.ReactNode; level: LevelRow }
const GROUPS: [ExamPhase, string][] = [["open", "Open now"], ["upcoming", "Coming up"], ["draft", "Drafts"], ["closed", "Closed"]];
function Grouped({ rows }: { rows: Line[] }) {
  return <div className="space-y-7 sm:space-y-10">{GROUPS.map(([phase, title]) => { const own = rows.filter((r) => r.phase === phase); return own.length ? <Section key={phase} title={title}><List>{own.map(({ exam: e, end }) => { const closeAt = effectiveCloseAt(e); return <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={phase === "open" || phase === "closed" ? (closeAt ? new Date(closeAt) : null) : e.startDate} tone={phase === "open" ? "brand" : "plain"} />} title={<span className="leading-snug sm:text-lg">{e.title}</span>} sub={<><span className="block">{e.subject}, {plural(e.questionCount, "question")}, {e.duration} min</span><span className="block">{when(e, phase)}</span></>} end={end} aside={phase === "draft" ? undefined : <ShareExamButton examId={String(e._id)} title={e.title} variant="ghost" />} />; })}</List></Section> : null; })}</div>;
}
/** Looks like a button, but the whole row is the link. */
const go = (text: string) => <span className={buttonClass("primary", "sm")}>{text}</span>;
const tag = (tone: Tone, text: string) => <Badge tone={tone}>{text}</Badge>;
const levelOf = (e: ExamDoc, own: Pick<LevelRow, "passed" | "percent" | "working" | "attempts">): LevelRow => ({ id: String(e._id), title: e.title, label: e.levelLabel ?? "", questions: e.questionCount, minutes: e.duration, status: e.status, ...(e.level !== undefined && { level: e.level }), ...own });

async function studentLines(user: ReadyUser): Promise<Line[]> {
  return (await examsForStudent(user)).map(({ exam, phase, attempt }) => {
    const done = attempt && attempt.status !== "in-progress" ? attempt : null, working = attempt?.status === "in-progress";
    return {
      exam, phase, level: levelOf(exam, { passed: Boolean(done && done.score >= exam.passingMarks), percent: done ? Math.round(done.percentage) : null, working, attempts: done ? 1 : 0 }),
      end: working ? go("Continue") : done ? tag("brand", `${Math.round(done.percentage)}%`) : phase === "open" ? go("Start") : phase === "closed" ? tag("neutral", "Not taken") : null,
    };
  });
}
async function staffLines(user: ReadyUser, self: boolean): Promise<Line[]> {
  const exams = await Exam.find(self ? { selfPractice: true } : { selfPractice: { $ne: true }, ...(!can(user, "reports:view:institute") && { teacherId: user.id }) }).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>();
  // Counted by the database: results are kept for good, so reading each one here would only get slower.
  const counts = new Map((await Attempt.aggregate<{ _id: unknown; all: number; now: number }>([{ $match: { examId: { $in: exams.map((e) => e._id) } } }, { $group: { _id: "$examId", all: { $sum: 1 }, now: { $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] } } } }] as never)).map((c) => [String(c._id), c]));
  return exams.map((exam) => {
    const n = counts.get(String(exam._id)) ?? { all: 0, now: 0 };
    return { exam, phase: examPhase(exam), level: levelOf(exam, { passed: false, percent: null, working: false, attempts: n.all }), end: n.now ? tag("brand", `${n.now} writing now`) : <span className="num text-sm text-muted">{plural(n.all, "attempt")}</span> };
  });
}

/** Two halves: what a teacher sets for a class, and five levels in every subject that anyone can take when they like. */
export default async function Exams({ searchParams }: PageProps<"/exams">) {
  const user = await requirePageUser(), sp = await searchParams, self = sp.tab === "self", subject = typeof sp.subject === "string" ? sp.subject.trim().slice(0, 100) : "";
  if (user.role === "fellowship") redirect("/community");
  // Management reads how exams go, teacher by teacher. The papers belong to the teachers.
  if (isManagementRole(user.role) && !can(user, "exams:manage")) return <ManagementExams teacher={typeof sp.teacher === "string" ? sp.teacher : ""} cls={typeof sp.class === "string" ? sp.class : ""} />;
  await connectDb();
  after(async () => { await maybeCloseExams(); await reportRecent(); });
  const staff = isStaffRole(user.role), canCreate = staff && can(user, "exams:manage");
  const [subjects, rows] = await Promise.all([
    self ? Subject.find().select("name").sort({ name: 1 }).lean<SubjectDoc[]>() : [],
    staff ? staffLines(user, self) : studentLines(user),
  ]);
  const levels = rows.filter((r) => r.exam.selfPractice && r.exam.level), inSubject = (name: string) => levels.filter((r) => sameSubject(r.exam.subject, name)).map((r) => r.level), given = rows.filter((r) => !r.exam.selfPractice);
  // The name comes from the address, so only one of our own subjects is shown.
  const chosen = subjects.find((s) => s.name.trim().toLowerCase() === subject.toLowerCase())?.name;
  return (
    <>
      <PageHeader title="Exams and quizzes" art={<RoadArt name="target" />} lead={self ? "Five levels in every subject. Take any of them when you like, as often as you like." : staff ? "Set a test for your classes whenever you want. Results are always kept." : "Tests from your teachers. Your results are always kept."}>
        {!self && canCreate && given.length > 0 && <LinkButton variant="secondary" href="/question-bank/new">From past tests</LinkButton>}
        {!self && canCreate && <LinkButton href="/exams/new">New exam</LinkButton>}
      </PageHeader>
      <div className="mb-7 flex flex-wrap items-center gap-3">
        <Choices label="Kind of exam" items={[{ href: "/exams", label: "Class", on: !self }, { href: "/exams?tab=self", label: "Try by yourself", on: self }]} />
        {chosen && <LinkButton href="/exams?tab=self" variant="secondary" size="sm">All subjects</LinkButton>}
      </div>
      {chosen ? <SubjectLevels subject={chosen} rows={inSubject(chosen)} staff={staff} edit={user.role === "admin"} />
        : self ? subjects.length ? <SubjectCards staff={staff} subjects={subjects.map((s) => ({ id: String(s._id), name: s.name, rows: inSubject(s.name) }))} /> : <Empty title="No subjects yet">Subjects the institute teaches show up here, with five levels each.</Empty>
          : given.length ? <Grouped rows={given} />
            : <Empty title={staff ? "Create your first exam" : "No exams yet"} action={canCreate ? <LinkButton href="/exams/new">New exam</LinkButton> : <LinkButton variant="secondary" href="/exams?tab=self">Try by yourself</LinkButton>}>{staff ? "Write questions yourself, import a CSV, or draft them with AI." : "When your teacher publishes an exam or quiz, it shows up here. Until then you can test yourself."}</Empty>}
    </>
  );
}
