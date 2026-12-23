"use client";
import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { hasMain, javaError, javaMain } from "@/lib/java-main";
import { readRun, withTables } from "@/lib/sql-result";
import { Play, X } from "./icons";
import { cellScript, readCell, type CellOut } from "@/lib/notebook";
import { Printed, Results, Shown } from "./notes-result";
import { CopyCode } from "./notes-progress";
import { Button } from "./ui";

const Tables = createContext("");
/** The practice tables travel with the page once, however many queries it has. */
export const PracticeTables = ({ sql, children }: { sql: string; children: ReactNode }) => <Tables value={sql}>{children}</Tables>;

/** Copies the practice tables along with the code, so that it works wherever it is pasted. */
export const CopyWithTables = ({ text, before }: { text: string; before?: string[] }) => <CopyCode text={[useContext(Tables), ...(before ?? []), text].join("\n\n") + "\n"} />;

/** Whether the last statement is a question, which always has an answer even when no row matches. */
const asks = (sql: string) => /^\s*(select|with|\()/i.test(sql.replace(/--[^\n]*/g, "").split(";").filter((x) => x.trim()).at(-1) ?? "");
type State = { kind: "idle" | "busy" | "lost" } | ({ kind: "done" } & ReturnType<typeof readRun>);
/** A query the reader can change and run on real MySQL. The tables are made fresh for every run, so nothing can be broken. The compiler isn't loaded until the first run. */
export function RunIt({ sql, lone }: { sql: string; lone?: boolean }) {
  const tables = useContext(Tables), id = useId(), [open, setOpen] = useState(false), [text, setText] = useState(sql), [state, setState] = useState<State>({ kind: "idle" }), busy = state.kind === "busy";
  async function run() {
    if (busy || !text.trim()) return;
    setState({ kind: "busy" });
    const { runSql } = await import("@/lib/runner"), r = await runSql(lone ? text : withTables(tables, text)).catch(() => null);
    setState(r ? { kind: "done", ...readRun(r) } : { kind: "lost" });
  }
  if (!open) return <Button size="sm" variant="secondary" className="mt-3" onClick={() => setOpen(true)}><Play aria-hidden />Run it yourself</Button>;
  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 pl-1"><label htmlFor={id} className="text-base font-medium">Change it and run it</label><Button size="sm" variant="quiet" onClick={() => setOpen(false)}><X aria-hidden />Close</Button></div>
      <textarea id={id} value={text} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void run(); } }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" rows={Math.min(18, Math.max(4, text.split("\n").length + 1))} className="field mt-2 resize-y overflow-x-auto font-mono text-base leading-[1.7] sm:text-[0.9375rem]" />
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={() => void run()} disabled={busy}><Play aria-hidden />{busy ? "Running" : "Run"}</Button>{text !== sql && !busy && <Button variant="quiet" onClick={() => { setText(sql); setState({ kind: "idle" }); }}>Start over</Button>}<span className="text-sm text-muted max-sm:hidden">or press Ctrl or ⌘ with Enter</span></div>
      <div aria-live="polite">
        {busy && <p className="mt-3 text-base text-muted">Asking MySQL. The first run takes a few seconds.</p>}
        {state.kind === "lost" && <p className="mt-3 rounded-xl bg-warn-soft px-4 py-3 text-base text-warn">MySQL didn&rsquo;t answer. Check your connection and run it again.</p>}
        {state.kind === "done" && <Results out={state.out} error={state.error} empty={!state.out.length && !state.error && asks(text)} />}
        {state.kind === "done" && !state.out.length && !state.error && !asks(text) && <p className="mt-3 text-base text-muted">Done. MySQL prints nothing after a change. Add a SELECT below it to see what it did.</p>}
      </div>
      {!lone && <p className="mt-3 pl-1 text-sm text-muted">The institute&rsquo;s five tables are made fresh for every run, so you can&rsquo;t break anything.</p>}
    </div>
  );
}

type Answer = { kind: "idle" | "busy" | "lost" } | { kind: "done"; out: string; error: string; slow: boolean };
/** The same for Python and Java. What the reader would type is written below the code, one answer on each line. */
export function RunCode({ lang, code, input }: { lang: "python" | "java"; code: string; input?: string }) {
  const java = lang === "java", who = java ? "Java" : "Python", id = useId(), [open, setOpen] = useState(false), [text, setText] = useState(code), [typed, setTyped] = useState(input ?? ""), [state, setState] = useState<Answer>({ kind: "idle" }), busy = state.kind === "busy", asks = input !== undefined || (java ? /System\.in\b/ : /\binput\s*\(/).test(text);
  async function run() {
    if (busy || !text.trim()) return;
    setState({ kind: "busy" });
    const { runTests } = await import("@/lib/runner"), r = (await runTests(lang, [java ? { name: "Main.java", content: javaMain(text) } : { name: "main.py", content: text }], [asks ? typed : ""]).catch(() => null))?.[0];
    setState(r ? { kind: "done", out: r.out.trimEnd(), error: r.ended === "failed" ? (java ? javaError(r.err) : r.err.trim().split("\n").at(-1)!.trim()) : "", slow: r.ended === "slow" } : { kind: "lost" });
  }
  if (!open) return <Button size="sm" variant="secondary" className="mt-3" onClick={() => setOpen(true)}><Play aria-hidden />Run it yourself</Button>;
  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 pl-1"><label htmlFor={id} className="text-base font-medium">Change it and run it</label><Button size="sm" variant="quiet" onClick={() => setOpen(false)}><X aria-hidden />Close</Button></div>
      <textarea id={id} value={text} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void run(); return; }
        // Enter keeps the spaces of the line above and adds four after a colon or an opening bracket.
        if (e.key === "Enter" && !e.nativeEvent.isComposing) { const el = e.currentTarget, line = el.value.slice(0, el.selectionStart).split("\n").at(-1)!; e.preventDefault(); document.execCommand("insertText", false, `\n${/^ */.exec(line)![0]}${(java ? /\{\s*$/ : /:\s*$/).test(line) ? "    " : ""}`); }
      }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" rows={Math.min(18, Math.max(4, text.split("\n").length + 1))} className="field mt-2 resize-y overflow-x-auto font-mono text-base leading-[1.7] sm:text-[0.9375rem]" />
      {asks && <label className="mt-3 block pl-1 text-base font-medium">What you type, one answer on each line<textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={Math.max(1, typed.split("\n").length)} spellCheck={false} className="field mt-2 resize-none font-mono text-base sm:text-[0.9375rem]" /></label>}
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={() => void run()} disabled={busy}><Play aria-hidden />{busy ? "Running" : "Run"}</Button>{(text !== code || typed !== (input ?? "")) && !busy && <Button variant="quiet" onClick={() => { setText(code); setTyped(input ?? ""); setState({ kind: "idle" }); }}>Start over</Button>}<span className="text-sm text-muted max-sm:hidden">or press Ctrl or ⌘ with Enter</span></div>
      <div aria-live="polite">
        {busy && <p className="mt-3 text-base text-muted">Running your code. The first run takes a few seconds.</p>}
        {state.kind === "lost" && <p className="mt-3 rounded-xl bg-warn-soft px-4 py-3 text-base text-warn">{who} didn&rsquo;t answer. Check your connection and run it again.</p>}
        {state.kind === "done" && <Printed text={state.out} error={state.error} who={who} />}
        {state.kind === "done" && state.slow && <p className="mt-3 rounded-xl bg-warn-soft px-4 py-3 text-base text-warn">It ran for too long, so it was stopped. Is there a loop that never ends?</p>}
        {state.kind === "done" && !state.out && !state.error && !state.slow && <p className="mt-3 text-base text-muted">It ran, and printed nothing. Use {java ? "System.out.println()" : "print()"} to see a value.</p>}
      </div>
      {java && !hasMain(code) && <p className="mt-3 pl-1 text-sm text-muted">These lines run inside main. The copy button above gives you the complete Main.java.</p>}
    </div>
  );
}

type Cell = { kind: "idle" | "busy" | "lost" } | { kind: "done"; got: CellOut };
/** One cell of a notebook. The café's tables and the cells above it run first, so it can always start fresh. */
export function RunCell({ code, before }: { code: string; before?: string[] }) {
  const start = useContext(Tables), id = useId(), [open, setOpen] = useState(false), [text, setText] = useState(code), [state, setState] = useState<Cell>({ kind: "idle" }), busy = state.kind === "busy", got = state.kind === "done" ? state.got : null;
  async function run() {
    if (busy || !text.trim()) return;
    setState({ kind: "busy" });
    const mark = `C${crypto.randomUUID().replaceAll("-", "")}`, { runPython } = await import("@/lib/runner"), r = await runPython(cellScript(start, before ?? [], text, mark)).catch(() => null), cell = r && readCell(r.stdout, mark);
    setState(cell ? { kind: "done", got: cell } : { kind: "lost" });
  }
  if (!open) return <Button size="sm" variant="secondary" className="mt-3" onClick={() => setOpen(true)}><Play aria-hidden />Run it yourself</Button>;
  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 pl-1"><label htmlFor={id} className="text-base font-medium">Change it and run it</label><Button size="sm" variant="quiet" onClick={() => setOpen(false)}><X aria-hidden />Close</Button></div>
      <textarea id={id} value={text} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); void run(); } }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" rows={Math.min(18, Math.max(4, text.split("\n").length + 1))} className="field mt-2 resize-y overflow-x-auto font-mono text-base leading-[1.7] sm:text-[0.9375rem]" />
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={() => void run()} disabled={busy}><Play aria-hidden />{busy ? "Running" : "Run"}</Button>{text !== code && !busy && <Button variant="quiet" onClick={() => { setText(code); setState({ kind: "idle" }); }}>Start over</Button>}<span className="text-sm text-muted max-sm:hidden">or press Shift with Enter, as in a notebook</span></div>
      <div aria-live="polite">
        {busy && <p className="mt-3 text-base text-muted">Opening the café. The first run takes a few seconds.</p>}
        {state.kind === "lost" && <p className="mt-3 rounded-xl bg-warn-soft px-4 py-3 text-base text-warn">Python didn&rsquo;t answer. Check your connection and run it again.</p>}
        {got && <Shown text={got.text} out={got.grids} note={got.note} error={got.error} chart={got.chart ? { src: `data:image/png;base64,${got.chart.data}`, w: got.chart.w, h: got.chart.h, alt: "The chart your code drew" } : undefined} />}
        {got && !got.text && !got.error && !got.grids.length && !got.chart && <p className="mt-3 text-base text-muted">It ran, and showed nothing. Write a name on the last line to see it, such as sales.</p>}
      </div>
      <p className="mt-3 pl-1 text-sm text-muted">{before?.length ? "The tables and the code above are ready. " : "The café’s tables are ready: sales, menu, people and year. "}Every run starts fresh, so you can&rsquo;t break anything.</p>
    </div>
  );
}
