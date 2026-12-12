"use client";
import { useState } from "react";
import { toast } from "sonner";
import { CHECKED, type CheckRow, type CodeTask, type LabTest } from "@/lib/checks";
import { langOf } from "@/lib/labs";
import { recheckWork } from "@/server/actions/checks";
import { draftWithAi } from "@/server/actions/live";
import { CodeInput, useAction } from "./client";
import { Check as Tick, X } from "./icons";
import { Button, Check, Field } from "./ui";

const FAILED = "Couldn't reach the code runner. Check your internet and try again.";
/** The runner is only downloaded by people who check code. */
export const runTests = async (...a: Parameters<typeof import("@/lib/runner").runTests>) => (await import("@/lib/runner")).runTests(...a);
export const runnerFailed = () => toast.error(FAILED, { id: "runner" });

const Output = ({ label, text }: { label: string; text: string }) => <div><dt className="text-sm text-muted">{label}</dt><dd><pre className="mt-0.5 max-h-40 overflow-auto rounded-lg bg-sunken px-3 py-2 font-mono text-sm whitespace-pre-wrap">{text || <span className="text-muted">Nothing</span>}</pre></dd></div>;
/** What each test made of the code. The first one that failed is open, because that's the one to fix. */
export function TestResults({ rows }: { rows: CheckRow[] }) {
  const first = rows.findIndex((r) => !r.pass);
  return (
    <ul className="space-y-2">{rows.map((r, i) => {
      const head = <>{r.pass ? <Tick filled className="size-6 shrink-0 text-brand" aria-hidden /> : <span className="grid size-6 shrink-0 place-items-center rounded-full bg-danger-soft text-danger"><X className="size-4" aria-hidden /></span>}<span className="font-medium">Test {i + 1}</span><span className="ml-auto text-sm text-muted">{r.hidden && "Hidden: "}{r.pass ? "passed" : r.ended === "slow" ? "took too long" : r.ended === "failed" && r.err ? "stopped with an error" : "not yet"}</span></>;
      if (!r.input && !r.expected) return <li key={i} className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-3">{head}</li>;
      return <li key={i}><details open={i === first} className="rounded-xl border border-line"><summary className="flex min-h-12 cursor-pointer items-center gap-3 px-3">{head}</summary><dl className="space-y-3 px-3 pb-3"><Output label="Input" text={r.input} /><Output label="Expected" text={r.expected} />{!r.pass && <Output label="Your program printed" text={r.got} />}{!r.pass && r.err && <Output label="Error" text={r.err} />}{r.ended === "slow" && <p className="text-sm text-muted">It was still running after 4 seconds. Look for a loop that never ends.</p>}</dl></details></li>;
    })}</ul>
  );
}

export interface ToRun { studentId: string; code: string }
/** For teachers: runs turned-in answers again on their own screen. */
export function RunAgain({ classId, workId, lang, inputs, testsKey, work, children }: { classId: string; workId: string; lang: string; inputs: string[]; testsKey: string; work: ToRun[]; children: React.ReactNode }) {
  const [at, setAt] = useState(0);
  async function go() {
    for (const [i, w] of work.entries()) {
      setAt(i + 1);
      const results = await runTests(lang, [{ name: langOf(lang)!.files[0]!.name, content: w.code }], inputs).catch(() => null);
      if (!results) { runnerFailed(); break; }
      const r = await recheckWork({ id: classId, classworkId: workId, studentId: w.studentId, key: testsKey, results }).catch(() => ({ ok: false as const, message: FAILED }));
      if (!r.ok) { toast.error(r.message); break; }
      if (i === work.length - 1) toast.success(work.length > 1 ? "All answers checked again" : `${r.data!.passed} of ${r.data!.total} tests passed`);
    }
    setAt(0);
  }
  return <Button variant="secondary" size="sm" disabled={at > 0 || !work.length} onClick={() => void go()}>{at ? (work.length > 1 ? `Checking ${at} of ${work.length}` : "Checking") : children}</Button>;
}

export const BLANK_TASK: CodeTask = { lang: "python", starter: "", solution: "", tests: [{ input: "", output: "", hidden: false }, { input: "", output: "", hidden: true }] };
/** The part of the classwork form for a coding problem. */
export function CodeTaskFields({ value: v, onChange, title, instructions, onDraft }: { value: CodeTask; onChange: (v: CodeTask) => void; title: string; instructions: string; onDraft: (text: string) => void }) {
  const { pending, run } = useAction(), [busy, setBusy] = useState(false), lang = langOf(v.lang)!;
  const test = (i: number, t: Partial<LabTest>) => onChange({ ...v, tests: v.tests.map((x, j) => (j === i ? { ...x, ...t } : x)) });
  async function fill() {
    setBusy(true);
    const r = await runTests(v.lang, [{ name: lang.files[0]!.name, content: v.solution }], v.tests.map((t) => t.input)).catch(() => null);
    setBusy(false);
    if (!r) return runnerFailed();
    const bad = r.findIndex((x) => x.ended !== "ok");
    if (bad >= 0) return void toast.error(`Your solution didn't finish test ${bad + 1}. ${r[bad]!.err.trim().split("\n").at(-1) ?? ""}`.slice(0, 220));
    onChange({ ...v, tests: v.tests.map((t, i) => ({ ...t, output: r[i]!.out.trimEnd() })) });
    toast.success("Expected outputs filled in from your solution");
  }
  const draft = () => run(() => draftWithAi({ type: "practical", language: lang.name, prompt: `${title}\n${instructions}`.trim().slice(0, 2000) }), (d) => {
    if (d?.type !== "practical") return;
    onDraft(d.question); onChange({ ...v, starter: d.starterCode, tests: d.testCases.slice(0, 5).map((t, i) => ({ input: t.input, output: t.output, hidden: i > 1 })) });
    toast("AI drafted this. Check the tests before you publish.");
  });
  return (
    <fieldset className="space-y-5 rounded-2xl border border-line p-4 sm:p-5">
      <legend className="px-1.5 font-semibold">The problem</legend>
      <div className="flex flex-wrap items-end gap-3"><Field label="Language"><select className="field min-w-40" value={v.lang} onChange={(e) => onChange({ ...v, lang: e.target.value })}>{CHECKED.map((k) => <option key={k} value={k}>{langOf(k)!.name}</option>)}</select></Field><Button variant="secondary" disabled={pending || !title.trim()} onClick={draft}>{pending ? "Drafting" : "Draft it with AI"}</Button></div>
      <Field label="Starter code (optional)" hint="What students see when they open it."><CodeInput className="min-h-28!" value={v.starter} maxLength={20_000} onChange={(starter) => onChange({ ...v, starter })} /></Field>
      <Field label="Your solution (optional)" hint="Only you can see it. It can fill in the expected outputs for you."><CodeInput className="min-h-28!" value={v.solution} maxLength={20_000} onChange={(solution) => onChange({ ...v, solution })} /></Field>
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3>Tests</h3><Button variant="secondary" size="sm" disabled={busy || !v.solution.trim()} onClick={() => void fill()}>{busy ? "Running your solution" : "Fill outputs from my solution"}</Button></div>
        <ul className="space-y-4">{v.tests.map((t, i) => (
          <li key={i} className="rounded-xl bg-sunken p-3 sm:p-4"><div className="mb-2 flex items-center justify-between gap-3"><span className="font-medium">Test {i + 1}</span>{v.tests.length > 1 && <button type="button" aria-label={`Remove test ${i + 1}`} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface" onClick={() => onChange({ ...v, tests: v.tests.filter((_, j) => j !== i) })}><X className="size-4" /></button>}</div>
            <div className="grid gap-3 sm:grid-cols-2"><label className="block"><span className="mb-1 block text-sm text-muted">What the program is given</span><textarea className="field font-mono text-sm" rows={3} maxLength={2000} value={t.input} onChange={(e) => test(i, { input: e.target.value })} /></label><label className="block"><span className="mb-1 block text-sm text-muted">What it should print</span><textarea className="field font-mono text-sm" rows={3} maxLength={3000} value={t.output} onChange={(e) => test(i, { output: e.target.value })} /></label></div>
            <div className="mt-3"><Check label="Hide this test from students" checked={t.hidden} onChange={(e) => test(i, { hidden: e.target.checked })} /></div></li>
        ))}</ul>
        {v.tests.length < 12 && <Button variant="quiet" size="sm" className="mt-3" onClick={() => onChange({ ...v, tests: [...v.tests, { input: "", output: "", hidden: true }] })}>Add a test</Button>}
      </div>
    </fieldset>
  );
}
