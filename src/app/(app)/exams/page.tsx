import type { Metadata } from "next";
import Link from "@/components/link";
import { Badge, Empty, LinkButton, PageHeader, Panel, type Tone } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { examPhase, type ExamPhase } from "@/lib/exam-core";
import { fmtDateTime, plural } from "@/lib/format";
import { Attempt, Exam } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { AttemptDoc, ExamDoc } from "@/lib/types";
import { examsForStudent } from "@/server/dashboard";
export const metadata: Metadata = { title: "Exams" };

const when = (e: ExamDoc, p: ExamPhase) => p === "upcoming" ? `Opens ${fmtDateTime(e.startDate)}` : p === "closed" ? `Closed${e.endDate ? ` ${fmtDateTime(e.endDate)}` : ""}` : e.endDate ? `Closes ${fmtDateTime(e.endDate)}` : "No closing time";
function Row({ exam, phase, end }: { exam: ExamDoc; phase: ExamPhase; end: React.ReactNode }) {
  return <li className="border-t border-line first:border-0"><Link href={`/exams/${exam._id}`} className="flex min-h-19 items-center justify-between gap-4 px-5 py-3 hover:bg-sunken"><span className="min-w-0"><span className="block text-lg font-medium break-words">{exam.title}</span><span className="block text-sm text-muted">{exam.subject}, {plural(exam.questionCount, "question")}, {exam.duration} minutes. {when(exam, phase)}</span></span><span className="shrink-0">{end}</span></Link></li>;
}
const GROUPS: [ExamPhase, string][] = [["open", "Open now"], ["upcoming", "Coming up"], ["draft", "Drafts"], ["closed", "Closed"]];
function Grouped({ rows }: { rows: { exam: ExamDoc; phase: ExamPhase; end: React.ReactNode }[] }) {
  return <div className="space-y-10">{GROUPS.map(([phase, title]) => { const own = rows.filter((r) => r.phase === phase); return own.length ? <section key={phase}><h2 className="mb-3">{title}</h2><Panel><ul>{own.map((r) => <Row key={String(r.exam._id)} {...r} />)}</ul></Panel></section> : null; })}</div>;
}
const tag = (tone: Tone, text: string) => <Badge tone={tone}>{text}</Badge>;

export default async function Exams() {
  const user = await requirePageUser();
  await connectDb();
  if (user.role === "student") {
    const rows = await examsForStudent(user);
    return <><PageHeader title="Exams and quizzes" />{rows.length ? <Grouped rows={rows.map(({ exam, phase, attempt }) => ({ exam, phase, end: attempt?.status === "in-progress" ? tag("warn", "In progress") : attempt ? tag("brand", `${Math.round(attempt.percentage)}%`) : phase === "open" ? tag("warn", "To do") : phase === "closed" ? tag("neutral", "Not taken") : null }))} /> : <Empty title="No exams yet">When your teacher publishes an exam or quiz, it will show up here.</Empty>}</>;
  }
  const exams = await Exam.find(user.role === "admin" ? {} : { teacherId: user.id }).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>();
  const attempts = await Attempt.find({ examId: { $in: exams.map((e) => e._id) } }).select("examId status").lean<AttemptDoc[]>();
  return <><PageHeader title="Exams and quizzes"><LinkButton href="/exams/new">New exam</LinkButton></PageHeader>{exams.length ? <Grouped rows={exams.map((exam) => { const own = attempts.filter((a) => String(a.examId) === String(exam._id)), now = own.filter((a) => a.status === "in-progress").length; return { exam, phase: examPhase(exam), end: now ? tag("brand", `${now} writing now`) : <span className="num text-sm text-muted">{plural(own.length, "attempt")}</span> }; })} /> : <Empty title="Create your first exam" action={<LinkButton href="/exams/new">New exam</LinkButton>}>Write questions yourself, import a CSV, or draft them with AI.</Empty>}</>;
}
