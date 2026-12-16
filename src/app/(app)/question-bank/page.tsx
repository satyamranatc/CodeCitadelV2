import type { Metadata } from "next";
import Form from "next/form";
import { QuestionPicker } from "@/components/question-picker";
import { RoadArt } from "@/components/roadmap-art";
import { Button, Empty, LinkButton, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { Attempt, Exam, Question } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { ExamDoc, QuestionDoc } from "@/lib/types";
export const metadata: Metadata = { title: "Question bank" };
const LIMIT = 50;
export default async function Bank({ searchParams }: PageProps<"/question-bank">) {
  const user = await requirePageUser("teacher", "admin");
  await connectDb();
  const sp = await searchParams, one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : ""), q = one("q").trim().slice(0, 100), subject = one("subject"), type = one("type"), page = Math.max(1, Number(one("page")) || 1);
  const exams = await Exam.find(user.role === "admin" ? {} : { teacherId: user.id }).select("title subject").sort({ createdAt: -1 }).lean<ExamDoc[]>();
  const locked = new Set((await Attempt.find({ examId: { $in: exams.map((e) => e._id) } }).distinct("examId")).map(String));
  const pool = exams.filter((e) => !subject || e.subject === subject);
  const rows = await Question.find({ examId: { $in: pool.map((e) => e._id) }, ...(q && { question: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }), ...(type === "coding" && { questionType: "practical" }), ...(type === "mcq" && { questionType: { $ne: "practical" } }) }).sort({ createdAt: -1 }).skip((page - 1) * LIMIT).limit(LIMIT + 1).lean<QuestionDoc[]>();
  const title = new Map(exams.map((e) => [String(e._id), e.title])), link = (p: number) => `/question-bank?${new URLSearchParams({ q, subject, type, exam: one("exam"), page: String(p) })}`;
  return (
    <><PageHeader title="Question bank" art={<RoadArt name="dice" />} lead="Every question from your exams. Select the ones you want and copy them into a new one." />
      <Form action="/question-bank" className="mb-6 grid gap-3 sm:grid-cols-[1fr_11rem_10rem_auto]"><input type="hidden" name="exam" value={one("exam")} /><input name="q" defaultValue={q} className="field" aria-label="Search questions" placeholder="Search questions" /><select name="subject" defaultValue={subject} aria-label="Subject" className="field"><option value="">All subjects</option>{[...new Set(exams.map((e) => e.subject))].sort().map((s) => <option key={s}>{s}</option>)}</select><select name="type" defaultValue={type} aria-label="Type" className="field"><option value="">All types</option><option value="mcq">Multiple choice</option><option value="coding">Coding</option></select><Button type="submit" variant="secondary">Search</Button></Form>
      {rows.length ? <QuestionPicker key={link(page)} target={one("exam")} exams={exams.filter((e) => !locked.has(String(e._id))).map((e) => ({ id: String(e._id), title: e.title }))} rows={rows.slice(0, LIMIT).map((r) => ({ id: String(r._id), text: r.question, from: title.get(String(r.examId)) ?? "", coding: r.questionType === "practical", marks: r.marks, difficulty: r.difficulty, answer: r.options.find((o) => o.id === r.correctAnswer)?.text ?? "" }))} /> : <Empty title={q || subject || type ? "No questions match" : "Your question bank is empty"}>{q || subject || type ? "Try a shorter search or clear the filters." : "Questions you add to any exam collect here for reuse."}</Empty>}
      {(page > 1 || rows.length > LIMIT) && <nav className="mt-6 flex gap-2" aria-label="Pages">{page > 1 && <LinkButton variant="secondary" href={link(page - 1)}>Newer</LinkButton>}{rows.length > LIMIT && <LinkButton variant="secondary" href={link(page + 1)}>Older</LinkButton>}</nav>}</>
  );
}
