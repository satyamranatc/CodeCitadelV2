import type { Metadata } from "next";
import { Tabs } from "@/components/client";
import { RoadArt } from "@/components/roadmap-art";
import { ShareExamButton } from "@/components/share-exam";
import { Badge, buttonClass, DateTile, Empty, LinkButton, List, PageHeader, Row, Section, type Tone } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { examPhase, type ExamPhase } from "@/lib/exam-core";
import { fmtDateTime, plural } from "@/lib/format";
import { Attempt, Exam } from "@/lib/models";
import { EXAM_TABS } from "@/lib/nav";
import { can, isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import type { AttemptDoc, ExamDoc } from "@/lib/types";
import { examsForStudent } from "@/server/dashboard";
export const metadata: Metadata = { title: "Exams" };

const when = (e: ExamDoc, p: ExamPhase) => p === "upcoming" ? `Opens ${fmtDateTime(e.startDate)}` : p === "closed" ? `Closed${e.endDate ? ` ${fmtDateTime(e.endDate)}` : ""}` : e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "No closing time";
type Line = { exam: ExamDoc; phase: ExamPhase; end: React.ReactNode };
const GROUPS: [ExamPhase, string][] = [["open", "Open now"], ["upcoming", "Coming up"], ["draft", "Drafts"], ["closed", "Closed"]];
function Grouped({ rows }: { rows: Line[] }) {
  return <div className="space-y-7 sm:space-y-10">{GROUPS.map(([phase, title]) => { const own = rows.filter((r) => r.phase === phase); return own.length ? <Section key={phase} title={title}><List>{own.map(({ exam: e, end }) => <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={phase === "open" || phase === "closed" ? e.endDate ?? null : e.startDate} tone={phase === "open" ? "brand" : "plain"} />} title={<span className="leading-snug sm:text-lg">{e.title}</span>} sub={<><span className="block">{e.subject}, {plural(e.questionCount, "question")}, {e.duration} min</span><span className="block">{when(e, phase)}</span></>} end={end} aside={<ShareExamButton examId={String(e._id)} title={e.title} variant="ghost" />} />)}</List></Section> : null; })}</div>;
}
/** Looks like a button, but the whole row is the link. */
const go = (text: string) => <span className={buttonClass("primary", "sm")}>{text}</span>;
const tag = (tone: Tone, text: string) => <Badge tone={tone}>{text}</Badge>;

export default async function Exams() {
  const user = await requirePageUser();
  await connectDb();
  if (isLearnerRole(user.role)) {
    const rows = await examsForStudent(user);
    return <><PageHeader title="Exams and quizzes" art={<RoadArt name="target" />} /><Tabs items={EXAM_TABS} />{rows.length ? <Grouped rows={rows.map(({ exam, phase, attempt }) => ({ exam, phase, end: attempt?.status === "in-progress" ? go("Continue") : attempt ? tag("brand", `${Math.round(attempt.percentage)}%`) : phase === "open" ? go("Start") : phase === "closed" ? tag("neutral", "Not taken") : null }))} /> : <Empty title="No exams yet">When your teacher publishes an exam or quiz, it will show up here.</Empty>}</>;
  }
  const exams = await Exam.find(can(user, "reports:view:institute") ? {} : { teacherId: user.id }).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>();
  const attempts = await Attempt.find({ examId: { $in: exams.map((e) => e._id) } }).select("examId status").lean<AttemptDoc[]>();
  const canCreate = can(user, "exams:manage");
  return <><PageHeader title="Exams and quizzes" art={<RoadArt name="target" />}>{canCreate && exams.length > 0 && <LinkButton variant="secondary" href="/question-bank/new">From past tests</LinkButton>}{canCreate && <LinkButton href="/exams/new">New exam</LinkButton>}</PageHeader><Tabs items={EXAM_TABS} />{exams.length ? <Grouped rows={exams.map((exam) => { const own = attempts.filter((a) => String(a.examId) === String(exam._id)), now = own.filter((a) => a.status === "in-progress").length; return { exam, phase: examPhase(exam), end: now ? tag("brand", `${now} writing now`) : <span className="num text-sm text-muted">{plural(own.length, "attempt")}</span> }; })} /> : <Empty title="Create your first exam" action={canCreate ? <LinkButton href="/exams/new">New exam</LinkButton> : undefined}>Write questions yourself, import a CSV, or draft them with AI.</Empty>}</>;
}
