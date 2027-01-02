"use client";
import { Plus, Trash2 } from "./icons";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { useState } from "react";
import { toast } from "sonner";
import { CHECKED, gradeRows, tidy } from "@/lib/checks";
import { langOf } from "@/lib/labs";
import { deleteQuestion, generateWithAi, importQuestions, markAnswer, saveExam, saveQuestion } from "@/server/actions/exams";
import { runTests } from "./checks";
import { ActionButton, CodeInput, Modal, useAction } from "./client";
import { Button, Check, Field } from "./ui";

export interface ExamValues {
  id?: string; kind: "exam" | "quiz"; title: string; subject: string; description: string; duration: number; startDate: string; endDate: string;
  examType: "classroom" | "open"; batches: string[]; passingPercent: number; negativeMarking: number; maxAttempts: number; shuffleQuestions: boolean; shuffleOptions: boolean;
  monitoring: "off" | "standard" | "strict"; violationLimit: number; answerVisibility: "after-submit" | "after-close" | "never"; programmingLanguage: string;
}
const Block = ({ title, children }: { title: string; children: React.ReactNode }) => <fieldset className="grid grid-cols-1 gap-5 border-t border-line pt-7 sm:grid-cols-2"><legend className="float-left mb-1 w-full text-xl font-semibold [font-stretch:114%] sm:col-span-2">{title}</legend>{children}</fieldset>;
/** "Core Java" is a Java exam. Only said when the subject is clear, so a teacher's own choice stays. */
const langIn = (s: string) => ([["dax", /\b(power\s?bi|dax)\b/i], ["javascript", /\b(java\s?script|js|react|node)\b/i], ["java", /\bjava\b/i], ["python", /\bpython\b/i], ["cpp", /c\+\+|\bcpp\b/i], ["sql", /\b(sql|dbms|database)\b/i], ["html", /\b(html|css)\b/i], ["c", /\bc (programming|language)\b/i]] as const).find(([, r]) => r.test(s))?.[0];
const LANGS = ["python", "javascript", "java", "c", "cpp", "sql", "html", "dax"];

export function ExamForm({ value, classes, subjects = [] }: { value: ExamValues; classes: { id: string; name: string }[]; /** The institute's own subjects, offered while typing. */ subjects?: string[] }) {
  const { pending, run } = useAction(); const router = useRouter();
  const [v, setV] = useState(value);
  const set = (p: Partial<ExamValues>) => setV((x) => ({ ...x, ...p }));
  const n = (k: keyof ExamValues) => ({ value: Number.isNaN(v[k] as number) ? "" : (v[k] as number), onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: e.target.valueAsNumber }) });
  const pickKind = (kind: "exam" | "quiz") => set(kind === "quiz" ? { kind, monitoring: "off", maxAttempts: 0 } : { kind, monitoring: "standard", maxAttempts: 1 });
  return (
    <form className="max-w-3xl space-y-9" onSubmit={(e) => { e.preventDefault(); run(() => saveExam(v), (d) => { if (!v.id && d) router.push(`/exams/${d.id}/questions`); }); }}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <fieldset className="flex gap-7 sm:col-span-2"><legend className="mb-2 font-medium">What is this?</legend>{([["exam", "Exam", "One attempt, monitored"], ["quiz", "Quiz", "Practice, retakes allowed"]] as const).map(([k, l, h]) => <label key={k} className="flex gap-2.5"><input type="radio" name="kind" className="mt-1 size-4.5 accent-brand" checked={v.kind === k} onChange={() => pickKind(k)} /><span className="font-medium">{l}<span className="block text-sm font-normal text-muted">{h}</span></span></label>)}</fieldset>
        <Field className="sm:col-span-2" label="Title"><input className="field" required maxLength={200} value={v.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Subject" hint="For student clarity only. AI question drafting follows only your prompt."><datalist id="subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist><input className="field" list="subjects" required maxLength={100} value={v.subject} onChange={(e) => { const lang = langIn(e.target.value); set({ subject: e.target.value, ...(lang && lang !== langIn(v.subject) && { programmingLanguage: lang }) }); }} /></Field>
        <Field label="Language for coding questions" hint="For student clarity & editor setup only. AI drafting follows only your prompt."><select className="field" value={v.programmingLanguage} onChange={(e) => set({ programmingLanguage: e.target.value })}>{[...new Set([v.programmingLanguage, ...LANGS])].map((l) => <option key={l}>{l}</option>)}</select></Field>
        <Field className="sm:col-span-2" label="Instructions for students (optional)"><textarea className="field" rows={3} maxLength={2000} value={v.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      </div>
      <Block title="Who and when">
        <Field label="Visibility" hint={v.examType === "classroom" ? "Only students enrolled in the selected classroom(s) can access this." : "Open to everyone on CodeCitadel — anyone can see and take it even if they don't follow you or belong to your classrooms."}><select className="field" value={v.examType} onChange={(e) => set({ examType: e.target.value as ExamValues["examType"] })}><option value="classroom">Classroom Only</option><option value="open">Everyone on CodeCitadel</option></select></Field>
        <Field label="Duration in minutes"><input className="field" type="number" required min={1} max={600} {...n("duration")} /></Field>
        {v.examType === "classroom" && <div className="sm:col-span-2"><p className="mb-1 font-medium">Classes</p>{classes.length ? classes.map((c) => <Check key={c.id} label={c.name} checked={v.batches.includes(c.id)} onChange={(e) => set({ batches: e.target.checked ? [...v.batches, c.id] : v.batches.filter((b) => b !== c.id) })} />) : <p className="text-muted">You have no classes yet. Create one, or switch visibility to Everyone on CodeCitadel.</p>}</div>}
        <Field label="Opens" hint="India time."><input className="field" type="datetime-local" required value={v.startDate} onChange={(e) => set({ startDate: e.target.value })} /></Field>
        <Field label="Closes (optional)" hint="Left blank, it closes 36 hours after opening. Results are always kept."><input className="field" type="datetime-local" value={v.endDate} onChange={(e) => set({ endDate: e.target.value })} /></Field>
      </Block>
      <Block title="Marking">
        <Field label="Pass mark in percent"><input className="field" type="number" min={0} max={100} {...n("passingPercent")} /></Field>
        <Field label="Marks lost per wrong answer" hint="0 for no negative marking."><input className="field" type="number" min={0} max={10} step="0.25" {...n("negativeMarking")} /></Field>
        <Field label="Attempts allowed"><select className="field" value={v.maxAttempts} onChange={(e) => set({ maxAttempts: Number(e.target.value) })}>{[1, 2, 3, 5].map((x) => <option key={x} value={x}>{x}</option>)}<option value={0}>Unlimited</option></select></Field>
        <Field label="Show correct answers" hint={v.answerVisibility === "after-submit" && v.maxAttempts !== 1 ? "While retakes are left, answers stay hidden until the exam closes." : v.answerVisibility === "after-close" ? (v.examType === "classroom" && v.maxAttempts === 1 ? "The exam closes by itself once everyone who started has submitted. You can also open the results yourself at any time." : "You open the results by closing the exam.") : undefined}><select className="field" value={v.answerVisibility} onChange={(e) => set({ answerVisibility: e.target.value as ExamValues["answerVisibility"] })}><option value="after-submit">As soon as the student submits</option><option value="after-close">When everyone has submitted</option><option value="never">Never</option></select></Field>
      </Block>
      <Block title="Monitoring">
        <Field label="Level" hint={{ off: "Nothing is recorded.", standard: "Records when a student leaves the tab, leaves full screen, copies or pastes.", strict: "Also blocks copy and paste, and hides the questions outside full screen." }[v.monitoring]}><select className="field" value={v.monitoring} onChange={(e) => set({ monitoring: e.target.value as ExamValues["monitoring"] })}><option value="off">Off</option><option value="standard">Standard</option><option value="strict">Strict</option></select></Field>
        {v.monitoring === "strict" && <Field label="Submit automatically after" hint="Number of alerts. 0 means never."><input className="field" type="number" min={0} max={100} {...n("violationLimit")} /></Field>}
        <div className="sm:col-span-2"><Check label="Shuffle question order" checked={v.shuffleQuestions} onChange={(e) => set({ shuffleQuestions: e.target.checked })} /><Check label="Shuffle options" checked={v.shuffleOptions} onChange={(e) => set({ shuffleOptions: e.target.checked })} /></div>
      </Block>
      <Button type="submit" disabled={pending}>{v.id ? "Save settings" : "Save and add questions"}</Button>
    </form>
  );
}

export interface QuestionValues {
  question: string; questionType: "text" | "code" | "practical"; codeSnippet: string; options: { id: string; text: string }[]; correctAnswer: string;
  testCases: { input: string; output: string; isSample: boolean }[]; marks: number; negativeMark: number; difficulty: "easy" | "medium" | "hard"; explanation: string;
}
const LETTERS = ["A", "B", "C", "D", "E"];
const blank = (): QuestionValues => ({ question: "", questionType: "text", codeSnippet: "", options: LETTERS.slice(0, 4).map((id) => ({ id, text: "" })), correctAnswer: "", testCases: [{ input: "", output: "", isSample: true }], marks: 1, negativeMark: 0, difficulty: "medium", explanation: "" });

export function QuestionEditor({ examId, questionId, value, trigger }: { examId: string; questionId?: string; value?: QuestionValues; trigger: React.ReactNode }) {
  const { pending, run } = useAction(); const [q, setQ] = useState(value ?? blank);
  const set = (p: Partial<QuestionValues>) => setQ((x) => ({ ...x, ...p })), coding = q.questionType === "practical";
  return (
    <Modal wide title={questionId ? "Edit question" : "Add question"} trigger={trigger}>{(close) => {
      const save = (more: boolean) => run(() => saveQuestion({ examId, questionId, data: { ...q, options: coding ? [] : q.options.filter((o) => o.text.trim()), testCases: coding ? q.testCases : [] } }), () => { if (!questionId) setQ({ ...blank(), questionType: q.questionType, marks: q.marks }); if (!more) close(); });
      return (
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(false); }}>
          <div className="grid grid-cols-3 gap-4"><Field label="Type"><select className="field" value={coding ? "practical" : "text"} onChange={(e) => set(e.target.value === "practical" ? { questionType: "practical", marks: 5, testCases: q.testCases.length ? q.testCases : blank().testCases } : { questionType: "text", marks: 1, options: q.options.length ? q.options : blank().options })}><option value="text">Multiple choice</option><option value="practical">Coding</option></select></Field><Field label="Marks"><input className="field" type="number" required min={0.5} max={100} step="0.5" value={Number.isNaN(q.marks) ? "" : q.marks} onChange={(e) => set({ marks: e.target.valueAsNumber })} /></Field><Field label="Difficulty"><select className="field" value={q.difficulty} onChange={(e) => set({ difficulty: e.target.value as QuestionValues["difficulty"] })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></Field></div>
          <Field label={coding ? "Problem statement" : "Question"}><textarea className="field" required rows={coding ? 6 : 3} maxLength={8000} value={q.question} onChange={(e) => set({ question: e.target.value })} /></Field>
          <Field label={coding ? "Starter code (optional)" : "Code shown with the question (optional)"}><CodeInput className="min-h-24" value={q.codeSnippet} onChange={(codeSnippet) => set({ codeSnippet })} /></Field>
          {coding ? <div><p className="font-medium">Test cases</p><p className="mb-3 text-sm text-muted">Students only see the ones marked as examples.</p>{q.testCases.map((t, i) => { const edit = (p: object) => set({ testCases: q.testCases.map((x, j) => (j === i ? { ...x, ...p } : x)) }); return (
            <div key={i} className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center"><textarea rows={1} className="field font-mono text-sm" aria-label={`Input ${i + 1}`} placeholder="Input" value={t.input} onChange={(e) => edit({ input: e.target.value })} /><textarea rows={1} required className="field font-mono text-sm" aria-label={`Expected output ${i + 1}`} placeholder="Expected output" value={t.output} onChange={(e) => edit({ output: e.target.value })} /><label className="flex items-center gap-2"><input type="checkbox" className="size-4.5 accent-brand" checked={t.isSample} onChange={(e) => edit({ isSample: e.target.checked })} />Example</label><button type="button" aria-label={`Remove test case ${i + 1}`} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-sunken" onClick={() => set({ testCases: q.testCases.filter((_, j) => j !== i) })}><Trash2 className="size-4" /></button></div>); })}<Button size="sm" variant="quiet" onClick={() => set({ testCases: [...q.testCases, { input: "", output: "", isSample: false }] })}><Plus />Add test case</Button></div>
            : <fieldset><legend className="mb-2 font-medium">Options <span className="font-normal text-muted">(select the correct one)</span></legend>{q.options.map((o, i) => <div key={o.id} className="mb-2 flex items-center gap-3"><input type="radio" name="correct" aria-label={`${o.id} is correct`} className="size-5 accent-brand" checked={q.correctAnswer === o.id} onChange={() => set({ correctAnswer: o.id })} /><span className="w-4 font-medium">{o.id}</span><input className="field" aria-label={`Option ${o.id}`} value={o.text} onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} /></div>)}{q.options.length < 5 && <Button size="sm" variant="quiet" onClick={() => set({ options: [...q.options, { id: LETTERS[q.options.length]!, text: "" }] })}><Plus />Add option {LETTERS[q.options.length]}</Button>}</fieldset>}
          <Field label={coding ? "Model solution (optional)" : "Explanation (optional)"} hint="Shown with the correct answer."><textarea className="field" rows={3} maxLength={8000} value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">{!questionId && <Button variant="secondary" disabled={pending} onClick={() => save(true)}>Save and add another</Button>}<Button type="submit" disabled={pending}>Save question</Button></div>
        </form>);
    }}</Modal>
  );
}
export const DeleteQuestion = ({ examId, id }: { examId: string; id: string }) => <ActionButton size="sm" variant="quiet" action={() => deleteQuestion({ examId, questionId: id })} confirm={{ title: "Delete this question?", body: "It is removed from this exam only.", cta: "Delete" }}>Delete</ActionButton>;

const TEMPLATE = `Type,Question,Option A,Option B,Option C,Option D,Correct Answer,Marks,Difficulty,Explanation,Test Input 1,Test Output 1,Test Input 2,Test Output 2
mcq,Which keyword defines a function in Python?,func,def,function,lambda,B,1,easy,def starts a function definition.,,,,
practical,"Read two integers and print their sum.",,,,,,5,easy,print(sum(map(int,input().split()))),2 3,5,10 -4,6
`;
export function ImportQuestions({ examId }: { examId: string }) {
  const { pending, run } = useAction(); const [skipped, setSkipped] = useState<string[]>([]);
  const read = (file: File) => Papa.parse<Record<string, unknown>>(file, { header: true, skipEmptyLines: "greedy", error: () => toast.error("That file couldn't be read. Save it as CSV and try again."), complete: ({ data }) => run(() => importQuestions({ examId, rows: data }), (d) => setSkipped(d?.skipped ?? [])) });
  return (
    <Modal title="Import questions" trigger={<Button variant="secondary">Import CSV</Button>}><div className="space-y-5">
      <p className="text-muted">Use one row per question. In Excel or Google Sheets, choose Download or Save as, then CSV.</p>
      <a className="font-medium text-brand-strong underline underline-offset-4" download="codecitadel-questions.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`}>Download the template</a>
      <Field label="CSV file"><input type="file" accept=".csv,text/csv" disabled={pending} className="field pt-2" onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ""; }} /></Field>
      {pending && <p role="status">Importing questions</p>}{skipped.length > 0 && <div className="rounded-lg bg-warn-soft p-4 text-warn"><p className="font-medium">These rows were skipped</p><ul className="mt-1 max-h-40 overflow-y-auto">{skipped.map((s) => <li key={s}>{s}</li>)}</ul></div>}
    </div></Modal>
  );
}
interface Doubt { text: string; why: string }
/** `parts` is the syllabus of the classes this exam is for, so nobody has to type its topics again. */
export function GenerateQuestions({ examId, language, parts = [] }: { examId: string; language: string; parts?: { title: string; topics: string[] }[] }) {
  const { pending, run } = useAction(), [topic, setTopic] = useState(""), [at, setAt] = useState(""), [doubts, setDoubts] = useState<Doubt[] | null>(null);
  /** Runs every drafted solution against its own tests, so a wrong expected output is found before a student meets it. */
  async function prove(lang: string, list: { text: string; solution: string; tests: { input: string; output: string }[] }[], close: () => void) {
    // Nothing to run, as with SQL and Power BI, which have no lab of their own here.
    const found: Doubt[] = [], file = langOf(lang)?.files[0]?.name;
    if (!file || !list.length) return close();
    for (const [i, q] of list.entries()) {
      setAt(`Testing coding question ${i + 1} of ${list.length}`);
      const r = await runTests(lang, [{ name: file, content: q.solution }], q.tests.map((t) => t.input)).catch(() => null);
      if (!r) { found.push({ text: q.text, why: "It couldn’t be tested just now. Try its solution yourself." }); continue; }
      const bad = gradeRows(q.tests.map((t) => ({ ...t, hidden: false })), r).map((x, n) => ({ ...x, n: n + 1 })).filter((x) => !x.pass), one = bad[0];
      if (one) found.push({ text: q.text, why: one.ended === "ok" ? `Test ${one.n} expects “${tidy(one.expected).slice(0, 60)}”, but the model solution prints “${tidy(one.got).slice(0, 60) || "nothing"}”.` : `The model solution doesn’t run on test ${one.n}.` });
    }
    setAt("");
    if (found.length) setDoubts(found); else { toast.success(`${list.length === 1 ? "The coding question was" : `All ${list.length} coding questions were`} run and the tests are right.`); close(); }
  }
  const busy = pending || Boolean(at);
  return (
    <Modal title="Draft questions with AI" trigger={<Button variant="secondary" onClick={() => setDoubts(null)}>Draft with AI</Button>}>{(close) => doubts ? (
      <div className="space-y-5"><p>The questions were added. {doubts.length === 1 ? "One of them needs" : `${doubts.length} of them need`} a look before you publish:</p><ul className="space-y-2">{doubts.map((d) => <li key={d.text} className="rounded-xl bg-warn-soft p-4"><p className="line-clamp-2 font-medium">{d.text}</p><p className="mt-1 text-warn">{d.why}</p></li>)}</ul><p className="text-muted">Press Edit on the question, then correct the test or the solution.</p><Button onClick={close}>Done</Button></div>
    ) : (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => generateWithAi({ examId, topic: f.get("topic"), mcqCount: Number(f.get("mcq")), codeCount: Number(f.get("code")), difficulty: f.get("difficulty") }), (d) => void prove(d?.lang ?? "", d?.toRun ?? [], close)); }}>
        {parts.length > 0 && <Field label="From the syllabus" hint="Its topics are added below. Pick more than one if you like."><select className="field" value="" onChange={(e) => { const p = parts[Number(e.target.value)]; if (p) setTopic((t) => `${t.trim() ? `${t.trim()}\n` : ""}${p.title}: ${p.topics.join(", ")}`.slice(0, 12000)); }}><option value="">Choose a part</option>{parts.map((p, i) => <option key={p.title + i} value={i}>{p.title}</option>)}</select></Field>}
        <Field label="Topic or lecture notes" hint="Short and exact works best. AI strictly follows ONLY what you write here (topics, constraints, and coding language)."><textarea className="field" name="topic" required rows={6} maxLength={12000} value={topic} onChange={(e) => setTopic(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3"><Field label="Multiple choice"><input className="field" name="mcq" type="number" min={0} max={100} defaultValue={5} /></Field><Field label="Coding"><input className="field" name="code" type="number" min={0} max={5} defaultValue={2} /></Field><Field className="max-sm:col-span-2" label="Difficulty"><select className="field" name="difficulty" defaultValue="medium"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></Field></div>
        <p className="text-sm text-muted">Questions are generated strictly from your direction above — exam Subject and Coding Language ({langOf(language)?.name ?? language}) are only for student clarity.{CHECKED.includes(language) && " Matching coding questions are also auto-tested."}</p>
        <Button type="submit" disabled={busy}>{at || (pending ? "Writing questions, up to a minute" : "Draft questions")}</Button>
      </form>
    )}</Modal>
  );
}
export function MarkAnswer({ attemptId, questionId, max, marks, feedback }: { attemptId: string; questionId: string; max: number; marks: number; feedback: string }) {
  const { pending, run } = useAction();
  return <form className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => markAnswer({ attemptId, questionId, marks: Number(f.get("marks")), feedback: String(f.get("feedback")) })); }}><Field label={`Marks out of ${max}`}><input name="marks" type="number" required min={0} max={max} step="any" defaultValue={marks} className="field w-28" /></Field><Field className="min-w-52 flex-1" label="Feedback"><input name="feedback" defaultValue={feedback} maxLength={4000} className="field" /></Field><Button type="submit" variant="secondary" disabled={pending}>Save marks</Button></form>;
}
