"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { BattleView } from "@/lib/battle";
import type { CheckItem } from "@/lib/data-lab";
import { pythonScript, readPython, type PythonRun } from "@/lib/data-lab/python-run";
import { planSql, readSql, type SqlRun } from "@/lib/data-lab/sql-run";
import { compare, type Issue } from "@/lib/design/compare";
import { measure } from "@/lib/design/measure";
import { onlyCss, sheetOf, starterOf, type Task } from "@/lib/design/tasks";
import { battleDataWork, battleDesign } from "@/server/actions/battle";
import type { BattleData } from "@/server/data-lab";
import { runnerFailed } from "./checks";
import { failed } from "./client";
import { CodeArea } from "./code-area";
import { CodeEditor } from "./code-editor";
import { useCodeLook } from "./code-look";
import { CodeLookButton } from "./code-look-button";
import { CellOut, Source, SqlOut } from "./data-room";
import { Say } from "./say";
import { Page, Stage } from "./design-stage";
import { Check, Play, X } from "./icons";
import { Button, cx, Panel } from "./ui";

/** What the room hands to the question on the table. `code` is what was typed, kept in this tab. */
export interface Turn { id: string; at: number; /** Not started, or out of time. */ shut: boolean; late: boolean; solved: boolean; code: string | undefined; type: (v: string) => void; landed: (battle: BattleView, solved: boolean) => void; picker: ReactNode }
const TimeUp = () => <p className="rounded-xl bg-gold-soft p-4 font-medium text-gold">Time is up. Counting the answers.</p>;

/** The goal and your page side by side, with a match that moves as you type. 80 is enough to count. */
export function DesignTurn({ task: t, id, at, shut, late, solved, code, type, landed, picker }: Turn & { task: Task }) {
  const [start] = useState(() => starterOf(t)), [first] = useState<{ html: string; css: string }>(() => { try { return code ? (JSON.parse(code) as { html: string; css: string }) : start; } catch { return start; } });
  const [now, setNow] = useState(first), [shown, setShown] = useState(first), [match, setMatch] = useState<number | null>(null), [met, setMet] = useState<boolean[]>([]), [issues, setIssues] = useState<Issue[]>([]), [busy, setBusy] = useState(false), given = onlyCss(t), { dark } = useCodeLook(), [file, setFile] = useState<"html" | "css">(given ? "css" : "html"), held = useRef(first);
  const [tall, setTall] = useState({ want: t.height, got: t.height });
  useEffect(() => { const timer = setTimeout(() => setShown(now), 250); return () => clearTimeout(timer); }, [now]);
  useEffect(() => {
    let off = false;
    const timer = setTimeout(() => { if (shown.html !== start.html || shown.css !== start.css) void measure(t, shown.html, shown.css).then((m) => { if (off) return; setMet(m.must.map((x) => x.ok)); setMatch(Math.round(compare(t.group, m.views, m.must, m.start).points * 10)); }, () => {}); }, 450);
    return () => { off = true; clearTimeout(timer); };
  }, [shown, t, start]);
  // These never change, or the pages would be drawn again with every tick of the clock.
  const onWant = useCallback((h: number) => setTall((x) => (x.want === h ? x : { ...x, want: h })), []), onGot = useCallback((h: number) => setTall((x) => (x.got === h ? x : { ...x, got: h })), []);
  const write = (next: { html: string; css: string }) => { held.current = next; setNow(next); type(JSON.stringify(next)); };
  async function submit() {
    if (busy || shut) return;
    setBusy(true);
    try {
      const { html, css } = held.current, m = await measure(t, html, css), own = compare(t.group, m.views, m.must, m.start);
      const r = await battleDesign({ id, at, html, css, parts: own.parts.map(({ part, got }) => ({ part, got })), found: own.issues.slice(0, 8).map((i) => i.text.slice(0, 200)) }).catch(failed);
      if (!r.ok) return void toast.error(r.message);
      setIssues(own.issues); setMatch(r.data!.passed); landed(r.data!.battle, r.data!.solved);
      if (!r.data!.solved) toast(`${r.data!.passed}% match. It counts from 80.`, { id: "battle-try" });
    } catch { toast.error("The page couldn’t be checked. Try once more."); } finally { setBusy(false); }
  }
  const pane = (name: string, html: string, css: string, height: number, on: (h: number) => void) => <section aria-label={name} className="flex min-h-0 min-w-0 flex-1 flex-col"><h3 className="border-b border-line px-4 py-2 text-sm">{name}</h3><div className="min-h-0 flex-1 overflow-auto bg-sunken"><Stage width={t.width} height={height}><Page html={html} css={css} width={t.width} height={t.height} title={name} onSize={on} /></Stage></div></section>;
  return (
    <div inert={shut && !late} className="grid grid-cols-1 min-h-0 flex-1 gap-3 lg:grid-cols-2">
      <div className="flex min-h-0 min-w-0 flex-col gap-3">
        <Panel aria-label="Design" className="shrink-0 space-y-3 p-4 lg:max-h-[45%] lg:overflow-y-auto">
          <div className="flex items-start gap-3"><div className="min-w-0 flex-1">{picker}</div>{match !== null && <p className="num shrink-0 text-xl font-semibold" aria-live="polite">{match}%<span className="block text-right text-xs font-normal text-muted">match</span></p>}<Button disabled={busy || shut || solved} onClick={() => void submit()}>{busy ? "Checking" : solved ? "Solved" : "Submit"}</Button></div>
          {late && <TimeUp />}
          <div><h2 className="text-lg">{t.title}</h2><p className="text-muted">{t.ask}</p></div>
          <ul aria-label="What your code needs" className="flex flex-wrap gap-1.5">{t.must.map((m, i) => <li key={m.say} className={cx("flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 text-sm", met[i] ? "border-transparent bg-brand-soft font-medium text-brand-strong" : "border-line text-muted")}>{met[i] && <Check aria-label="Done" className="size-3.5" />}{m.say}</li>)}</ul>
          {issues.length > 0 && !solved && <ul aria-label="What to fix first" className="list-disc space-y-1 pl-5 text-sm">{issues.slice(0, 3).map((i) => <li key={i.text}>{i.text}</li>)}</ul>}
        </Panel>
        {/* Our own editor, so nobody waits for another site while the clock runs. */}
        <div className={cx("flex h-96 flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink lg:h-auto lg:min-h-0 lg:flex-1", dark && "dark")}>
          <div className="flex shrink-0 items-center gap-1 border-b border-line px-2 py-1"><div role="group" aria-label="File" className="flex flex-1 gap-1">{(given ? (["css", "html"] as const) : (["html", "css"] as const)).map((k) => <button key={k} type="button" aria-pressed={file === k} onClick={() => setFile(k)} className={cx("min-h-10 rounded-lg px-3 font-mono text-sm transition-colors", file === k ? "bg-sunken font-medium text-ink" : "text-muted hover:text-ink")}>{k === "css" ? "styles.css" : "index.html"}</button>)}</div><CodeLookButton /></div>
          <div className="min-h-0 flex-1"><CodeArea key={file} file={file === "css" ? "styles.css" : "index.html"} label={file === "css" ? "Your CSS" : "Your HTML"} value={now[file]} onChange={(v) => write({ ...held.current, [file]: v })} maxLength={40_000} /></div>
        </div>
      </div>
      <div className="flex min-h-0 min-w-0 flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface max-lg:order-first">
        {pane("The goal", t.html, sheetOf(t, t.css), tall.want, onWant)}{pane("Your page", shown.html, sheetOf(t, shown.css), tall.got, onGot)}
      </div>
    </div>
  );
}

/** One SQL or pandas question: the tables on the left, one editor and its output on the right. */
export function DataTurn({ q, id, at, shut, late, solved, code, type, landed, picker }: Turn & { q: BattleData }) {
  const { dark } = useCodeLook(), { room } = q, sql = room.kind === "sql", value = code ?? q.starter;
  const [busy, setBusy] = useState<"" | "run" | "check">(""), [sqlRun, setSqlRun] = useState<SqlRun | null>(null), [cell, setCell] = useState<PythonRun | null>(null), [checks, setChecks] = useState<CheckItem[] | null>(null);
  useEffect(() => { void import("@/lib/runner").then((r) => r.warm(sql ? "mysql" : "python")); }, [sql]);
  /** Runs it, and judges it too when asked. Null means the compiler couldn't be reached. */
  async function work(judge: boolean): Promise<CheckItem[] | null> {
    const runner = await import("@/lib/runner"), mark = `M${crypto.randomUUID().replaceAll("-", "")}`;
    if (room.kind === "sql") {
      const plan = planSql(room.task, room.setup, value, mark, judge), r = readSql(room.task, plan, plan.script ? await runner.runSql(plan.script) : null, mark, judge);
      if (r) setSqlRun(r);
      return r && (r.checks ?? []);
    }
    const raw = await runner.runPython(pythonScript(room.task, [], value, mark, judge)), r = raw && readPython(raw.stdout, raw.stderr, mark);
    if (r) setCell(r);
    return r && (r.checks ?? [{ label: "The code runs without an error", ok: false, note: r.error }]);
  }
  async function go(judge: boolean) {
    if (busy || shut) return;
    if (!value.trim()) return void toast.error("This is empty. Write something to run.", { id: "data-run" });
    setBusy(judge ? "check" : "run");
    const list = await work(judge).catch(() => null);
    if (!list) { setBusy(""); return runnerFailed(); }
    if (!judge) return setBusy("");
    const r = await battleDataWork({ id, at, code: value, checks: list.length ? list.map((c) => c.ok) : [false] }).catch(failed);
    setBusy("");
    if (!r.ok) return void toast.error(r.message);
    setChecks(list); landed(r.data!.battle, r.data!.solved);
  }
  return (
    <div inert={shut && !late} className="grid grid-cols-1 min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(20rem,28rem)_minmax(0,1fr)]">
      <Panel aria-label="Question" className="space-y-5 overflow-y-auto p-5">
        {picker}
        <div aria-live="polite">{late ? <TimeUp /> : checks && <><p className="mb-2 font-medium">{checks.filter((c) => c.ok).length} of {checks.length} checks passed</p><ul className="space-y-2">{checks.map((c) => <li key={c.label} className="flex gap-2.5">{c.ok ? <Check aria-label="Passed" className="mt-0.5 size-5 shrink-0 text-brand" /> : <X aria-label="Not passed" className="mt-0.5 size-5 shrink-0 text-danger" />}<span className="min-w-0">{c.label}{!c.ok && c.note && <span className="block text-sm break-words text-muted">{c.note}</span>}</span></li>)}</ul></>}</div>
        <div><h2 className="text-xl">{q.title}</h2><p className="mt-2 leading-relaxed"><Say text={q.ask} /></p></div>
        <Source room={room} />
      </Panel>
      <section aria-label="Your code" className="flex min-h-[32rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:min-h-0">
        <div className="flex items-center gap-2 border-b border-line p-2 pl-4"><span className="flex-1 font-medium">{sql ? "SQL" : "Python"}</span><CodeLookButton /><Button size="sm" variant="secondary" disabled={busy !== "" || shut} onClick={() => void go(false)}><Play filled aria-hidden className="size-4" />{busy === "run" ? "Running" : "Run"}</Button><Button size="sm" disabled={busy !== "" || shut || solved} onClick={() => void go(true)}>{busy === "check" ? "Checking" : solved ? "Solved" : "Submit"}</Button></div>
        <div className={cx("min-h-0 flex-[3] bg-surface text-ink [--code-size:1rem]", dark && "dark")}><CodeEditor lang={sql ? "mysql" : "python"} file={sql ? "answer.sql" : "answer.py"} label={sql ? "Your SQL" : "Your Python"} value={value} maxLength={30_000} dark={dark} onRun={() => void go(false)} onChange={type} /></div>
        <div aria-live="polite" aria-busy={busy !== ""} className={cx("min-h-0 flex-[2] overflow-y-auto border-t border-line p-4 transition-opacity", busy && "opacity-60")}>{sqlRun ? <SqlOut run={sqlRun} /> : cell ? <CellOut out={cell} /> : <p className="text-muted">{busy ? "Starting. The first run takes a few seconds." : "Press Run to see what your code does."}</p>}</div>
      </section>
    </div>
  );
}
