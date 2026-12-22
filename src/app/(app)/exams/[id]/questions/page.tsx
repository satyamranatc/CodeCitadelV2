import type { Metadata } from "next";
import { DeleteQuestion, GenerateQuestions, ImportQuestions, QuestionEditor } from "@/components/exam-forms";
import { QuestionBody } from "@/components/question";
import { Button, Empty, LinkButton, Panel } from "@/components/ui";
import { plural } from "@/lib/format";
import { Attempt, Batch } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import { aiConfigured } from "@/lib/ai";
import { plain, type BatchDoc } from "@/lib/types";
import { examForStaff, questionsOf } from "@/server/exams";
import { syllabusOf } from "@/server/syllabus";
export const metadata: Metadata = { title: "Questions" };

export default async function Questions({ params }: PageProps<"/exams/[id]/questions">) {
  const user = await requirePageUser("teacher", "admin");
  const { id } = await params;
  const exam = await examForStaff(id, user);
  const [qs, started] = await Promise.all([questionsOf(id), Attempt.exists({ examId: id })]);
  const syllabus = started || !exam.batches?.length ? [] : [...(await syllabusOf((await Batch.find({ _id: { $in: exam.batches } }).select("subjectId").lean<BatchDoc[]>()).map((b) => ({ id: String(b._id), subjectId: b.subjectId })))).values()], parts = [...new Map(syllabus.flatMap((s) => s.parts).map((p) => [p.title, { title: p.title, topics: p.topics.map((t) => t.title) }])).values()];
  return (
    <div className="max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2>{plural(qs.length, "question")}, {plural(qs.reduce((s, q) => s + q.marks, 0), "mark")}</h2>{!started && <div className="flex flex-wrap gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:*:px-2 max-sm:[&>:nth-child(3)]:col-span-2 max-sm:[&>:last-child]:order-first max-sm:[&>:last-child]:col-span-2">{aiConfigured() && <GenerateQuestions examId={id} language={exam.programmingLanguage || "python"} parts={parts} />}<ImportQuestions examId={id} /><LinkButton variant="secondary" href={`/question-bank?exam=${id}`}>From question bank</LinkButton><QuestionEditor examId={id} trigger={<Button>Add question</Button>} /></div>}</div>
      {started && <p className="mb-5 rounded-lg bg-warn-soft px-4 py-3 text-warn">Students have started this exam, so its questions are locked. Duplicate it to make changes.</p>}
      {qs.length ? <ol className="space-y-3">{qs.map((q, i) => <li key={String(q._id)}><Panel className="p-4 sm:p-5"><div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm text-muted">Question {i + 1}, {plural(q.marks, "mark")}, {q.difficulty}</p>{!started && <div className="flex"><QuestionEditor examId={id} questionId={String(q._id)} value={{ question: q.question, questionType: q.questionType === "image" ? "text" : q.questionType, codeSnippet: q.codeSnippet, options: plain(q.options), correctAnswer: q.correctAnswer ?? "", testCases: q.testCases.map((t) => ({ input: t.input, output: t.output, isSample: Boolean(t.isSample) })), marks: q.marks, negativeMark: q.negativeMark, difficulty: q.difficulty, explanation: q.explanation }} trigger={<Button size="sm" variant="quiet">Edit</Button>} /><DeleteQuestion examId={id} id={String(q._id)} /></div>}</div><QuestionBody q={plain(q)} /></Panel></li>)}</ol>
        : <Empty title="Add your first question">Write one here, import a CSV, or copy from your question bank.</Empty>}
    </div>
  );
}
