"use client";
import { useEffect, useRef, useState } from "react";
import { canCheck, gradeRows, type CheckRow, type RunResult } from "@/lib/checks";
import { langOf } from "@/lib/labs";
import { runTests } from "./checks";
import { SandboxEditor } from "./sandbox-editor";
import { Check, Play, X } from "./icons";
import { LangMark } from "./lab-bits";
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
type Shown = { kind: "run"; r: RunResult } | { kind: "tests"; rows: CheckRow[] } | { kind: "lost" };

/**
 * The coding lab inside an exam. The editor is ours, not the compiler's, so every change is saved with the exam,
 * pasting is noticed, and typing never looks like leaving the page. Only running needs the compiler.
 */
export function ExamLab({ language, value, samples, onChange }: { language: string; value: string; samples: { input: string; output: string }[]; onChange: (code: string) => void }) {
  const key = keyOf(language), lang = langOf(key), can = canCheck(key), file = key === "html" ? "index.html" : (lang?.files[0]!.name ?? "code.txt");
  const [input, setInput] = useState(samples[0]?.input ?? ""), [busy, setBusy] = useState<"" | "run" | "tests">(""), [slow, setSlow] = useState(false), [shown, setShown] = useState<Shown | null>(null), [line, setLine] = useState<number | null>(null), box = useRef<HTMLDivElement>(null), alive = useRef(true);
  useEffect(() => { alive.current = true; if (can) void import("@/lib/runner").then((m) => m.warm(key)); return () => { alive.current = false; }; }, [can, key]);
  const reads = /Scanner|BufferedReader|\binput\s*\(|scanf|cin\s*>>|gets|readline|stdin/.test(value) || Boolean(input);
  async function go(kind: "run" | "tests") {
    if (busy || !can) return;
    setBusy(kind); setSlow(false); setLine(null);
    const wait = setTimeout(() => setSlow(true), 12_000);
    const r = await runTests(key, [{ name: file, content: value }], kind === "run" ? [input] : samples.map((s) => s.input)).catch(() => null);
    clearTimeout(wait);
    if (!alive.current) return;
    setBusy(""); setSlow(false);
    if (!r) setShown({ kind: "lost" });
    else {
      setShown(kind === "run" ? { kind: "run", r: r[0]! } : { kind: "tests", rows: gradeRows(samples.map((s) => ({ ...s, hidden: false })), r) });
      setLine(errorLine(key, r.find((x) => x.ended === "failed")?.err ?? ""));
    }
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  const label = "text-sm font-medium text-muted", mono = "font-mono text-[0.875rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]";
  return (
    <section aria-label="Coding lab" className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:h-full">
      <div className="flex items-center gap-2 border-b border-line bg-sunken pr-2 sm:pr-2.5">
        <p className="flex min-h-12 items-center gap-2 border-r border-line bg-surface px-3 font-mono text-sm font-medium sm:px-4"><LangMark lang={key} className="size-6 rounded-md text-[0.6875rem]" />{file}</p>
        <span className="flex-1" />
        {can && <>{samples.length > 0 && <Button size="sm" variant="secondary" disabled={busy !== ""} onClick={() => void go("tests")}>{busy === "tests" ? "Testing" : <><span className="sm:hidden">Test</span><span className="max-sm:hidden">Test examples</span></>}</Button>}
          <Button size="sm" disabled={busy !== ""} onClick={() => void go("run")}><Play filled aria-hidden className={cx(busy === "run" && "animate-pulse")} />{busy === "run" ? "Running" : "Run"}</Button></>}
      </div>
      <div className="h-[24rem] min-h-0 sm:h-[28rem] lg:h-auto lg:flex-[3]">
        <SandboxEditor
          lang={key}
          label={`Your ${lang?.name ?? language} code`}
          hideOutput
          files={[{ name: file, content: value }]}
          fallbackFile={file}
          fallbackLine={line}
          maxLength={50_000}
          onRun={() => void go("run")}
          onChange={(files) => {
            const next = files[0]?.content;
            if (typeof next === "string" && next !== value) { setLine(null); onChange(next); }
          }}
        />
      </div>
      {can ? <div ref={box} className="grid min-h-0 border-t border-line sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] lg:flex-[2]">
        <label className={cx("flex min-h-0 flex-col p-3 max-sm:border-b sm:border-r border-line sm:p-4", !reads && "opacity-60")}><span className={label}>Input, one value on each line</span><textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={2000} spellCheck={false} autoCapitalize="off" autoCorrect="off" className="field mt-2 min-h-16 flex-1 resize-none font-mono text-base sm:text-sm" /></label>
        <div className="min-h-40 overflow-y-auto p-3 sm:p-4" aria-live="polite">
          {busy ? <p className="text-muted">{slow ? "This is taking longer than usual. Your code is saved, so you can keep writing." : busy === "run" ? "Running your code" : "Trying every example"}</p>
            : !shown ? <><p className={label}>Output</p><p className="mt-2 text-muted">Press Run to see what your program prints.{samples.length > 0 && " Test examples compares it with the examples in the question."}</p></>
            : shown.kind === "lost" ? <p className="rounded-xl bg-warn-soft px-4 py-3 text-warn">The compiler didn&rsquo;t answer. Your code is saved and will still be marked. Try Run again in a moment.</p>
            : shown.kind === "run" ? <Output r={shown.r} mono={mono} label={label} />
            : <><p className="font-semibold">{shown.rows.filter((x) => x.pass).length} of {shown.rows.length} {shown.rows.length === 1 ? "example" : "examples"} right</p>
              <ul className="mt-3 space-y-3">{shown.rows.map((x, i) => <li key={i} className="rounded-xl bg-sunken p-3"><p className={cx("flex items-center gap-2 font-medium", x.pass ? "text-brand-strong" : "text-danger")}>{x.pass ? <Check className="size-4.5" aria-hidden /> : <X className="size-4.5" aria-hidden />}Example {i + 1} {x.pass ? "is right" : x.ended === "slow" ? "took too long" : "is different"}</p>
                {!x.pass && <div className="mt-2 grid gap-3 sm:grid-cols-2"><div><p className={label}>It should print</p><pre className={mono}>{x.expected}</pre></div><div><p className={label}>Yours printed</p><pre className={mono}>{x.got.trimEnd() || "(nothing)"}</pre></div>{x.err.trim() && <pre className={cx(mono, "text-danger sm:col-span-2")}>{x.err.trim()}</pre>}</div>}</li>)}</ul>
              {shown.rows.some((x) => !x.pass && x.got.trim()) && <p className="mt-3 text-sm text-muted">Messages such as &ldquo;Enter a number&rdquo; also count as output here. They don&rsquo;t cost marks.</p>}</>}
        </div>
      </div> : <p className="border-t border-line p-4 text-sm text-muted">Your code is read and marked after you submit. {lang?.name ?? language} can&rsquo;t be run here.</p>}
    </section>
  );
}
function Output({ r, mono, label }: { r: RunResult; mono: string; label: string }) {
  const empty = /NoSuchElementException|EOFError/.test(r.err);
  return <><p className={label}>Output</p>
    {r.out.trimEnd() && <pre className={cx(mono, "mt-2")}>{r.out.trimEnd()}</pre>}
    {r.ended === "ok" && !r.out.trim() && <p className="mt-2 text-muted">It ran, and printed nothing.</p>}
    {r.ended === "slow" && <p className="mt-2 rounded-xl bg-warn-soft px-4 py-3 text-warn">It ran for too long, so it was stopped. Is there a loop that never ends?</p>}
    {r.ended !== "slow" && r.err.trim() && <pre className={cx(mono, "mt-2 text-danger")}>{r.err.trim()}</pre>}
    {empty && <p className="mt-2 rounded-xl bg-warn-soft px-4 py-3 text-warn">Your program asked for more input than it was given. Type it in the Input box, one value on each line.</p>}</>;
}
