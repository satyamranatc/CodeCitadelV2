"use client";
import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { readRun, withTables } from "@/lib/sql-result";
import { Play, X } from "./icons";
import { Results } from "./notes-result";
import { Button } from "./ui";

const Tables = createContext("");
/** The practice tables travel with the page once, however many queries it has. */
export const PracticeTables = ({ sql, children }: { sql: string; children: ReactNode }) => <Tables value={sql}>{children}</Tables>;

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
