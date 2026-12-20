"use client";
import { useEffect, useRef, useState } from "react";
import { canCheck, gradeRows, type CheckRow, type RunResult } from "@/lib/checks";
import { plural } from "@/lib/format";
import { DAX, langOf } from "@/lib/labs";
import { runTests } from "./checks";
import { Modal } from "./client";
import { CodeEditor } from "./code-editor";
import { flipCodeLook, useCodeLook } from "./code-look";
import { Check, Moon, Play, RefreshCw, Sun } from "./icons";
import { LangMark } from "./lab-bits";
import { TestResults } from "./test-results";
import { Button, cx } from "./ui";

/** What a student starts from when the teacher gave no starter code. */
const SHELL: Record<string, string> = {
  java: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n\n    }\n}\n",
  c: "#include <stdio.h>\n\nint main() {\n\n    return 0;\n}\n",
  cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n\n    return 0;\n}\n",
};
const keyOf = (lang: string) => (lang === "sql" ? "mysql" : lang);
export const startOf = (lang: string, starter: string) => (starter.trim() ? starter : (SHELL[lang] ?? ""));
/** The line of their own code an error points to. Java, C and C++ name it first; Python names it last. */
export function errorLine(lang: string, err: string) {
  const all = [...err.matchAll(lang === "python" ? /main\.py", line (\d+)/g : lang === "java" ? /\w+\.java:(\d+)/g : /(?:main\.(?:c|cpp)|index\.js):(\d+)/g)];
  return Number((lang === "python" ? all.at(-1) : all[0])?.[1]) || null;
}
type Shown = { r: RunResult } | "lost" | null;
type Tab = "check" | "run";

/**
 * The coding lab inside an exam. Every change is saved with the exam, pasting is noticed, and typing never looks like leaving the page.
 * Check compares the program with the examples in the question. Run tries it with any input. Hidden tests stay on the server.
 */
export function ExamLab({ language, value, starter, samples, hidden, onChange }: { language: string; value: string; starter: string; samples: { input: string; output: string }[]; hidden: number; onChange: (code: string) => void }) {
  const key = keyOf(language), lang = key === DAX.key ? DAX : langOf(key), can = canCheck(key), file = key === "html" ? "index.html" : (lang?.files[0]!.name ?? "code.txt"), tests = samples.length > 0;
  const [input, setInput] = useState(samples[0]?.input ?? ""), [busy, setBusy] = useState<"" | Tab>(""), [slow, setSlow] = useState(false), [tab, setTab] = useState<Tab>(tests ? "check" : "run"), [ran, setRan] = useState<Shown>(null), [rows, setRows] = useState<CheckRow[] | "lost" | null>(null), [old, setOld] = useState(false), [line, setLine] = useState<number | null>(null), [fresh, setFresh] = useState(0), box = useRef<HTMLDivElement>(null), alive = useRef(true), { dark, fixed } = useCodeLook();
  useEffect(() => { alive.current = true; if (can) void import("@/lib/runner").then((m) => m.warm(key)); return () => { alive.current = false; }; }, [can, key]);
  async function go(kind: Tab) {
    if (busy || !can) return;
    setBusy(kind); setTab(kind); setSlow(false); setLine(null); setOld(false);
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const wait = setTimeout(() => setSlow(true), 12_000);
    const r = await runTests(key, [{ name: file, content: value }], kind === "run" ? [input] : samples.map((s) => s.input)).catch(() => null);
    clearTimeout(wait);
    if (!alive.current) return;
    setBusy(""); setSlow(false);
    if (kind === "run") setRan(r ? { r: r[0]! } : "lost"); else setRows(r ? gradeRows(samples.map((s) => ({ ...s, hidden: false })), r) : "lost");
    setLine(errorLine(key, r?.find((x) => x.ended === "failed")?.err ?? ""));
  }
  const passed = Array.isArray(rows) ? rows.filter((x) => x.pass).length : 0, all = Array.isArray(rows) && passed === rows.length;
  const tabs: [Tab, string][] = [...(tests ? [["check", "Check result"] as [Tab, string]] : []), ["run", "Try your own input"]];
  const lost = <p className="rounded-xl bg-warn-soft px-4 py-3 text-warn">The compiler didn&rsquo;t answer. Your code is saved and will still be marked. Try again in a moment.</p>;
  const waiting = <p className="text-muted">{slow ? "This is taking longer than usual. Your code is saved, so you can keep writing." : busy === "run" ? "Running your program" : `Checking your program with ${plural(samples.length, "example")}`}</p>;
  return (
    <section aria-label="Your code" className={cx("flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink [--code-size:1rem] lg:h-full", dark && "dark")}>
      <div className="flex items-center gap-2 border-b border-line py-1.5 pr-2 pl-3 sm:pl-4">
        <p className="flex min-w-0 items-center gap-2 text-sm font-medium"><LangMark lang={key} className="size-6 shrink-0 rounded-md text-[0.6875rem]" /><span className="truncate max-sm:sr-only">{lang?.name ?? language}</span></p>
        <span className="flex-1" />
        {!fixed && <button type="button" onClick={flipCodeLook} aria-label={dark ? "Use a white screen for code" : "Use a black screen for code"} title={dark ? "White screen" : "Black screen"} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink">{dark ? <Sun className="size-4.5" aria-hidden /> : <Moon className="size-4.5" aria-hidden />}</button>}
        {value !== starter && <Modal title="Start this answer again?" trigger={<button type="button" aria-label="Start again" title="Start again" className="grid size-10 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><RefreshCw className="size-4.5" aria-hidden /></button>}>{(close) => <><p>Your code for this question is replaced with what was there at the beginning.</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Keep my code</Button><Button onClick={() => { close(); setLine(null); onChange(starter); setFresh((n) => n + 1); }}>Start again</Button></div></>}</Modal>}
        {can && <><Button size="sm" variant={tests ? "secondary" : "primary"} disabled={busy !== ""} onClick={() => void go("run")}><Play filled aria-hidden className={cx(busy === "run" && "animate-pulse")} />{busy === "run" ? "Running" : "Run"}</Button>
          {tests && <Button size="sm" disabled={busy !== ""} onClick={() => void go("check")}><Check aria-hidden />{busy === "check" ? "Checking" : "Check code"}</Button>}</>}
      </div>
      <div className="h-[24rem] min-h-0 sm:h-[28rem] lg:h-auto lg:flex-[3]"><CodeEditor lang={key} file={file} label={`Your ${lang?.name ?? language} code`} value={value} maxLength={50_000} line={line} fresh={fresh} dark={dark} onRun={() => void go(tests ? "check" : "run")} onChange={(v) => { setLine(null); setOld(true); onChange(v); }} /></div>
      {can ? <div ref={box} className="flex min-h-0 flex-col border-t border-line lg:flex-[2]">
        <div role="tablist" aria-label="Output" className="flex gap-1 border-b border-line px-2 sm:px-3">{tabs.map(([k, name]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx("-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-2 text-sm font-medium transition-colors", tab === k ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink")}>{name}{k === "check" && Array.isArray(rows) && <span className={cx("num rounded-full px-2 py-0.5 text-xs", all ? "bg-brand-soft text-brand-strong" : "bg-danger-soft text-danger")}>{passed} of {rows.length}</span>}</button>)}</div>
        <div role="tabpanel" aria-live="polite" className="min-h-44 flex-1 overflow-y-auto p-3 sm:p-4">
          {tab === "check" ? (busy === "check" ? waiting : rows === "lost" ? lost : !rows ? <p className="text-muted">Press Check code to compare your program with {samples.length === 1 ? "the example" : `the ${samples.length} examples`} in the question. You can check as often as you like.</p>
            : <div className="space-y-4"><div><p className={cx("text-lg font-semibold", old ? "text-muted" : all ? "text-brand-strong" : "text-danger")}>{all ? (rows.length === 1 ? "The example is right" : `All ${rows.length} examples are right`) : `${passed} of ${rows.length} ${rows.length === 1 ? "example" : "examples"} right`}</p>
                <p className="text-sm text-muted">{old ? "You changed the code after this check. Check it again." : all ? (hidden ? `${plural(hidden, "more test")} you can’t see ${hidden === 1 ? "is" : "are"} used when your code is marked.` : "Your code is marked after you submit.") : "Open the one marked with a cross to see what is different."}</p></div><TestResults rows={rows} /></div>)
            : <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="text-sm font-medium text-muted">Input, one value on each line</span><textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} maxLength={2000} spellCheck={false} autoCapitalize="off" autoCorrect="off" className="field mt-2 resize-none font-mono text-base" /></label>
                <div className="min-w-0">{busy === "run" ? waiting : ran === "lost" ? lost : ran ? <Output r={ran.r} /> : <><p className="text-sm font-medium text-muted">Output</p><p className="mt-2 text-muted">Press Run to see what your program prints.</p></>}</div></div>}
        </div>
      </div> : <p className="border-t border-line p-4 text-sm text-muted">Your code is read and marked after you submit. {lang?.name ?? language} can&rsquo;t be run here.</p>}
    </section>
  );
}
function Output({ r }: { r: RunResult }) {
  const empty = /NoSuchElementException|EOFError/.test(r.err), mono = "mt-2 overflow-x-auto rounded-lg bg-sunken px-3 py-2 font-mono text-base leading-relaxed";
  return <><p className="text-sm font-medium text-muted">Output</p>
    {r.out.trimEnd() && <pre className={mono}>{r.out.trimEnd()}</pre>}
    {r.ended === "ok" && !r.out.trim() && <p className="mt-2 text-muted">It ran, and printed nothing.</p>}
    {r.ended === "slow" && <p className="mt-2 rounded-xl bg-warn-soft px-4 py-3 text-warn">It ran for too long, so it was stopped. Is there a loop that never ends?</p>}
    {r.ended !== "slow" && r.err.trim() && <pre className={cx(mono, "text-danger")}>{r.err.trim()}</pre>}
    {empty && <p className="mt-2 rounded-xl bg-warn-soft px-4 py-3 text-warn">Your program asked for more input than it was given. Type it in the Input box, one value on each line.</p>}</>;
}
