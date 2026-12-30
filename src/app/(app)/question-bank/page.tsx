import type { Metadata } from "next";
import Form from "next/form";
import { QuestionPicker } from "@/components/question-picker";
import { RoadArt } from "@/components/roadmap-art";
import { Button, Empty, LinkButton, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { Attempt } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import { bankOf } from "@/server/question-bank";
export const metadata: Metadata = { title: "Question bank" };
const LIMIT = 50;
export default async function Bank({ searchParams }: PageProps<"/question-bank">) {
  const user = await requirePageUser("teacher", "admin");
  await connectDb();
  const sp = await searchParams, one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : ""), q = one("q").trim().slice(0, 100), subject = one("subject"), type = one("type"), from = one("from"), into = one("exam"), page = Math.max(1, Number(one("page")) || 1);
  const { exams, list, total } = await bankOf(user), by = new Map(exams.map((e) => [String(e._id), e])), words = q.toLowerCase();
  const locked = new Set((await Attempt.distinct("examId", { examId: { $in: exams.map((e) => e._id) } })).map(String));
  const found = list.filter((x) => (!words || x.q.question.toLowerCase().includes(words)) && (!from || x.exams.includes(from)) && (!subject || x.exams.some((e) => by.get(e)?.subject === subject)) && (!type || (x.q.questionType === "practical") === (type === "coding")));
  const rows = found.slice((page - 1) * LIMIT, page * LIMIT), link = (p: number) => `/question-bank?${new URLSearchParams({ q, subject, type, from, exam: into, page: String(p) })}`, saved = total - list.length;
  return (
    <><PageHeader title="Question bank" art={<RoadArt name="dice" />} lead={`Every question you have asked, shown once.${saved ? ` ${list.length} different questions, ${saved} repeats put together.` : ""}`}>{list.length > 0 && <LinkButton href={`/question-bank/new${into ? `?exam=${into}` : ""}`}>{into ? "Fill it from past tests" : "Make a test from past ones"}</LinkButton>}</PageHeader>
      <Form action="/question-bank" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_12rem_11rem_10rem_auto]"><input type="hidden" name="exam" value={into} /><input name="q" defaultValue={q} className="field" aria-label="Search questions" placeholder="Search questions" /><select name="from" defaultValue={from} aria-label="Test" className="field"><option value="">All tests</option>{exams.map((e) => <option key={String(e._id)} value={String(e._id)}>{e.title}</option>)}</select><select name="subject" defaultValue={subject} aria-label="Subject" className="field"><option value="">All subjects</option>{[...new Set(exams.map((e) => e.subject))].sort().map((s) => <option key={s}>{s}</option>)}</select><select name="type" defaultValue={type} aria-label="Type" className="field"><option value="">All types</option><option value="mcq">Multiple choice</option><option value="coding">Coding</option></select><Button type="submit" variant="secondary">Search</Button></Form>
      {rows.length ? <QuestionPicker key={link(page)} target={into} exams={exams.filter((e) => !locked.has(String(e._id))).map((e) => ({ id: String(e._id), title: e.title }))} rows={rows.map(({ q: r, exams: used }) => ({ id: String(r._id), text: r.question, code: r.questionType === "practical" ? "" : r.codeSnippet, from: used.map((e) => by.get(e)?.title ?? ""), coding: r.questionType === "practical", marks: r.marks, difficulty: r.difficulty, answer: r.options.find((o) => o.id === r.correctAnswer)?.text ?? "" }))} /> : <Empty title={list.length ? "No questions match" : "Your question bank is empty"}>{list.length ? "Try a shorter search or clear the filters." : "Questions you add to any exam collect here for reuse."}</Empty>}
      {(page > 1 || found.length > page * LIMIT) && <nav className="mt-6 flex gap-2" aria-label="Pages">{page > 1 && <LinkButton variant="secondary" href={link(page - 1)}>Newer</LinkButton>}{found.length > page * LIMIT && <LinkButton variant="secondary" href={link(page + 1)}>Older</LinkButton>}</nav>}</>
  );
}
