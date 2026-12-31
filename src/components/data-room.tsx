"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { colorLines, type Kind } from "@/lib/code-color";
import { isTrack, playHref, rowsOf, trackHref, type CheckItem, type DatasetSpec, type JsReply, type TrackId } from "@/lib/data-lab";
import { jsPage, judgeJs, lineOf, newMark } from "@/lib/data-lab/js-run";
import { pythonScript, readPython, type PythonRun } from "@/lib/data-lab/python-run";
import { judgeReact, loadReact } from "@/lib/data-lab/react-run";
import { planSql, readSql, type SqlRun } from "@/lib/data-lab/sql-run";
import { plural } from "@/lib/format";
import { READY, type SuggestData } from "@/lib/suggest";
import { judgeDataWork, reviewDataWork, saveDataWork, type DataVerdict } from "@/server/actions/data-lab";
import type { DataTaskView } from "@/server/data-lab";
import { runnerFailed } from "./checks";
import { CodeArea } from "./code-area";
import { useCodeLook } from "./code-look";
import { CodeLookButton } from "./code-look-button";
import { Buddy } from "./buddy";
import { FocusButton } from "./focus";
import { ArrowLeft, ArrowRight, Bulb, Check, CloudOff, Database, Play, Plus, RefreshCw, Sparkle, Trash2, X } from "./icons";
import { JsStage, type JsPlay } from "./js-stage";
import { Busy, ReviewBody } from "./lab-panels";
import Link from "./link";
import { ReactFiles, ReactPreview, useLiveApp } from "./react-bench";
import { Say } from "./say";
import { Sparks } from "./sparks";
import { useStudyTime } from "./study-time";
import { Button, cx, LinkButton, Ring } from "./ui";

const OFFLINE = { ok: false as const, message: "Couldn't reach the server. Check your connection and try again." };
const SPLIT = "\n# %%\n", tight = (s: string) => s.replace(/\s+/g, "");
interface Cell { key: number; code: string; out: PythonRun | null; n: number }
const toCells = (code: string): Cell[] => code.split(/\r?\n# %%\r?\n/).map((c, i) => ({ key: i, code: c.trimEnd(), out: null, n: 0 }));
type Side = "task" | "code" | "result";

/** Rows and columns from a file, a query or a notebook. `index` sets the first column apart, as pandas does. */
export function DataTable({ head, rows, index, tall }: { head: string[]; rows: string[][]; index?: boolean; tall?: boolean }) {
  const gap = (c: string) => !c || /^(NULL|NaN|NaT|None|<NA>)$/.test(c), right = head.map((_, i) => rows.length > 0 && rows.every((r) => gap(r[i]!) || /^-?[\d,]+(\.\d+)?$/.test(r[i]!)));
  return (
    <div tabIndex={0} role="region" aria-label="Table" className={cx("overflow-auto overscroll-x-contain rounded-xl border border-line", tall ? "max-h-96" : "max-h-72")}>
      <table className="min-w-full border-collapse text-sm">
        <thead><tr>{head.map((h, i) => <th key={i} scope="col" className={cx("sticky top-0 bg-sunken px-3 py-2 font-medium whitespace-nowrap", right[i] ? "text-right" : "text-left")}>{h}</th>)}</tr></thead>
        <tbody className="num">{rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className={cx("px-3 py-1.5 whitespace-nowrap", ((index && !j) || gap(c)) && "text-muted", right[j] && "text-right")}>{c || "empty"}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
const Wrong = ({ text }: { text: string }) => <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 font-mono text-sm break-words whitespace-pre-wrap text-danger">{text}</p>;

/** What a cell showed, in the order Jupyter would: printed text, then the table or the chart. */
export function CellOut({ out }: { out: PythonRun }) {
  const t = out.table, none = !out.text && !out.error && !t && !out.chart;
  return (
    <div className="space-y-3">
      {out.text && <pre className="max-h-80 overflow-auto font-mono text-sm leading-relaxed">{out.text}</pre>}
      {t && <div><DataTable index tall head={[t.indexName, ...t.columns]} rows={t.rows.map((r) => [r.index, ...r.values])} /><p className="num mt-1.5 text-sm text-muted">{plural(t.shape[0], "row")}, {plural(t.shape[1], "column")}{t.truncated && `. The first ${t.rows.length} are shown.`}</p></div>}
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn a moment ago, in this browser */}
      {out.chart && <img src={`data:image/png;base64,${out.chart}`} alt="The chart your code drew" className="max-h-[28rem] w-auto max-w-full rounded-xl bg-white" />}
      {out.error && <Wrong text={out.error} />}
      {none && <p className="text-sm text-muted">It ran and showed nothing. Put a name on the last line to see what it holds.</p>}
    </div>
  );
}
export function SqlOut({ run }: { run: SqlRun }) {
  if (!run.steps.length) return <p className="text-sm text-muted">There is no statement yet. Write one and end it with a semicolon.</p>;
  return (
    <ol className="space-y-4">{run.steps.map((s, i) => (
      <li key={i}>
        <p className="mb-1.5 flex items-center gap-2 text-sm"><span className={cx("num shrink-0 rounded-md px-1.5 py-0.5", s.error ? "bg-danger-soft text-danger" : "bg-sunken text-muted")}>Line {s.line}</span><code className="min-w-0 truncate font-mono text-muted">{s.text.replace(/\s+/g, " ")}</code></p>
        {s.error ? <Wrong text={s.error} /> : s.grid ? <><DataTable head={s.grid.head} rows={s.grid.rows} /><p className="num mt-1.5 text-sm text-muted">{plural(s.grid.rows.length, "row")}</p></> : <p className="flex items-center gap-2"><Check aria-hidden className="size-4.5 shrink-0 text-brand" />{s.done}</p>}
      </li>
    ))}</ol>
  );
}

const Onward = ({ v, track }: { v: DataVerdict; track: TrackId }) => <LinkButton className="w-full" href={v.next ? `${trackHref(track)}/${v.next.id}` : trackHref(track)}>{v.next ? <><span className="truncate">Next: {v.next.title}</span><ArrowRight aria-hidden /></> : "Back to all levels"}</LinkButton>;
/** The score first, then each check, so the first thing to fix is never far away. */
function Verdict({ v, checks, track }: { v: DataVerdict; checks: CheckItem[]; track: TrackId }) {
  return (
    <div className="@container space-y-4">
      <div className="flex items-center gap-3 @sm:gap-4">
        <span className="relative shrink-0"><Ring key={`${v.score}${v.passed}`} value={v.score} className="size-16 @sm:size-20"><strong className="block text-lg leading-none @sm:text-xl font-semibold">{v.score}</strong><span className="text-xs text-muted @max-sm:sr-only">of 100</span></Ring>{v.solved && <Sparks size="size-36!" late={760} />}</span>
        <div className="min-w-0"><h2 className="text-lg text-balance @sm:text-xl">{v.solved ? (v.first ? "Right on the first try" : "Solved") : v.score >= 50 ? "Nearly there" : "Not yet"}</h2><p className="text-muted">{v.earned ? `You earned ${v.earned} points.` : `${v.passed} of ${v.total} checks passed.`}</p></div>
        <Buddy mood={v.solved ? "great" : v.score >= 50 ? "good" : "kind"} className="ml-auto size-14 shrink-0 @sm:size-20" />
      </div>
      <ul className="space-y-2.5">{checks.map((c, i) => <li key={c.label} className="flex gap-2.5">{c.ok ? <Check aria-label="Passed" className="mt-0.5 size-5 shrink-0 text-brand" /> : <X aria-label="Not passed" className="mt-0.5 size-5 shrink-0 text-danger" />}<span className="min-w-0"><span className={cx("break-words", !c.ok && "font-medium")}>{isTrack(track) ? c.label : <Say text={c.label} />}</span>{!c.ok && c.note && c.note !== checks[i - 1]?.note && <span className="block text-sm break-words text-muted">{isTrack(track) ? c.note : <Say text={c.note} />}</span>}</span></li>)}</ul>
      {v.opened && <p className="rounded-xl bg-brand-soft px-3.5 py-2.5 text-brand-strong">New level open: <span className="font-medium">{v.opened}</span></p>}
      {v.solved && <Onward v={v} track={track} />}
    </div>
  );
}

function Hints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);
  return (
    <div className="space-y-2" aria-live="polite">
      {hints.slice(0, shown).map((h, i) => <p key={i} className="flex gap-2.5 rounded-xl bg-gold-soft px-3.5 py-3"><Bulb aria-hidden className="mt-0.5 size-5 shrink-0 text-gold" /><span className="min-w-0"><Say text={h} /></span></p>)}
      {shown < hints.length && <Button variant="secondary" size="sm" className="min-h-11!" onClick={() => setShown(shown + 1)}><Bulb aria-hidden />{shown ? `Next hint (${shown} of ${hints.length} shown)` : "Show a hint"}</Button>}
    </div>
  );
}

const COLOR: Record<Kind, string | undefined> = { word: "text-brand-strong", text: "text-[#0b7050] dark:text-[#6ee7b7]", number: "text-warn", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": undefined };
/** What a React app has to do. Each line gets its tick at the moment the app can do it. After the first check, it also says what is missing. */
function Goals({ labels, live, told }: { labels: string[]; live: CheckItem[] | null; told: boolean }) {
  return (
    <section aria-label="What it should do"><h3 className="text-base">What it should do</h3>
      <ul className="mt-2.5 space-y-2.5">{labels.map((label, i) => { const c = live?.[i + 1]; return (
        <li key={label} className="flex gap-2.5">{c?.ok ? <Check key="yes" filled aria-label="Done" className="stamp mt-0.5 size-5 shrink-0 text-brand" /> : <span key="no" role="img" aria-label="Not yet" className="mt-0.5 grid size-5 shrink-0 place-items-center"><span className="size-4 rounded-full border-2 border-line-strong" /></span>}
          <span className={cx("min-w-0 break-words transition-colors", c?.ok && "text-muted")}><Say text={label} />{told && c && !c.ok && c.note && <span className="block text-sm text-muted"><Say text={c.note} /></span>}</span></li>); })}</ul>
    </section>
  );
}

/** The page a JavaScript question works on, and what its server answers. Both are only to read. */
function PageSource({ task }: { task: { html?: string; api?: Record<string, JsReply> } }) {
  if (!task.html && !task.api) return null;
  return (
    <section aria-label="What is ready" className="space-y-2">
      {task.html && <details open className="overflow-hidden rounded-xl border border-line"><summary className="flex min-h-11 items-center gap-2 px-3.5 font-medium">The HTML of the page</summary><pre tabIndex={0} aria-label="The HTML of the page" className="overflow-x-auto border-t border-line bg-sunken px-3.5 py-3 font-mono text-[0.8125rem] leading-relaxed"><code>{colorLines(task.html, "html", "index.html").map((line, i) => <span key={i} className="block min-h-[1.6em]">{line.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>)}</span>)}</code></pre></details>}
      {task.api && <details open={!task.html} className="overflow-hidden rounded-xl border border-line"><summary className="flex min-h-11 items-center gap-2 px-3.5 font-medium">What the server answers</summary><div className="space-y-2.5 border-t border-line p-3.5 text-sm"><p className="text-muted">A small practice server. It takes about a third of a second for {Object.values(task.api).some((r) => r.ms) ? "most answers" : "every answer"}.</p>{Object.entries(task.api).map(([path, r]) => <div key={path}><p className="font-mono font-medium break-words">{path}{r.fails ? "" : ` gives ${r.status ?? 200}`}{r.ms ? `, after ${r.ms / 1000} seconds` : ""}</p>{r.fails ? <p className="text-muted">There is no answer at all, as without internet.</p> : <pre tabIndex={0} aria-label={`Answer of ${path}`} className="overflow-x-auto font-mono text-muted">{JSON.stringify(r.body)}</pre>}</div>)}<p className="text-muted">Any other address gives 404.</p></div></details>}
    </section>
  );
}

/** What there is to work with: the tables already in the database, or the file already loaded. */
export function Source({ room }: { room: DataTaskView["room"] }) {
  if (room.kind === "js" || room.kind === "react") return <PageSource task={room.task} />;
  // The tables a question needs come first and are already open. The others wait below, closed.
  const uses = (name: string) => room.kind === "sql" && new RegExp(`\\b${name}\\b`).test(room.task.want ?? room.task.ask);
  if (room.kind === "sql") return (
    <section aria-label="Your data"><h3 className="flex items-center gap-2 text-base"><Database aria-hidden className="size-5 text-brand" />Your database</h3>
      {room.task.kit === "server" ? <p className="mt-1 text-sm text-muted">There is nothing here yet. You are about to create the first database.</p> : room.task.kit === "empty" ? <p className="mt-1 text-sm text-muted">You are inside <code className="font-mono">school</code>, and it has no tables yet.</p>
        : <><p className="mt-1 mb-2 text-sm text-muted">These tables are ready. Every run starts with them as you see them here, so nothing you try can break them.</p><div className="space-y-2">{room.tables.toSorted((a, b) => Number(uses(b.name)) - Number(uses(a.name))).map((t) => (
          <details key={t.name} open={uses(t.name)} className="overflow-hidden rounded-xl border border-line"><summary className="flex min-h-11 items-center gap-2 px-3.5"><code className="font-mono font-medium">{t.name}</code><span className="num text-sm text-muted">{plural(t.rows.length, "row")}</span>{room.tables.length > 2 && uses(t.name) && <span className="ml-auto text-sm font-medium text-brand-strong">Used here</span>}</summary>
            <div className="space-y-2.5 border-t border-line p-3"><ul className="flex flex-wrap gap-1.5">{t.columns.map((c) => <li key={c.name} className="rounded-md bg-sunken px-2 py-1 font-mono text-[0.8125rem]">{c.name} <span className="text-muted">{c.type.toLowerCase()}{c.key && `, ${c.key} key`}</span></li>)}</ul><DataTable head={t.columns.map((c) => c.name)} rows={t.rows} /></div></details>
        ))}</div></>}
    </section>
  );
  if (!room.file.csv) return null;
  const [head, ...rows] = rowsOf(room.file.csv);
  return (
    <section aria-label="Your data"><h3 className="flex items-center gap-2 text-base"><Database aria-hidden className="size-5 text-brand" /><code className="font-mono">{room.file.filename}</code></h3>
      <p className="mt-1 mb-2 text-sm text-muted">{room.file.about} {room.kind === "python" && room.task.fresh ? "It lies next to your notebook. You open it yourself." : <>It is already loaded as <code className="font-mono text-ink">df</code>.</>}</p>
      <DataTable head={head!} rows={rows} />
    </section>
  );
}

/** What a notebook can offer while typing: the file's columns, the names that are ready, and anything the other cells made. */
export const wordsFor = (file: DatasetSpec, others: string[], plot: boolean, fresh?: boolean): SuggestData => ({ columns: file.columns.map((c) => c.name), beside: others.join("\n"), names: [...(file.csv && !fresh ? [["df", file.filename] as [string, string]] : []), ...READY.filter(([n]) => plot || n !== "plt")] });

export function DataRoom({ view, hasAi }: { view: DataTaskView; hasAi: boolean }) {
  const { dark } = useCodeLook(), paper = cx("bg-surface text-ink", dark && "dark");
  const { info, room } = view, { id, track, level } = info, sql = room.kind === "sql", js = room.kind === "js" ? room.task : null, react = room.kind === "react" ? room : null, /** It runs right here, in this browser. */ web = !isTrack(track), /** One editor, not a notebook. */ single = sql || web, at = level.tasks.findIndex((t) => t.id === id);
  const [cells, setCells] = useState<Cell[]>(() => (single ? [{ key: 0, code: info.code, out: null, n: 0 }] : toCells(info.code))), [sqlRun, setSqlRun] = useState<SqlRun | null>(null);
  const [busy, setBusy] = useState<"" | "run" | "check" | "review">(""), [active, setActive] = useState<number | null>(null), [side, setSide] = useState<Side>("task"), [saved, setSaved] = useState<"" | "saving" | "saved" | "failed">("");
  const [verdict, setVerdict] = useState<{ v: DataVerdict; checks: CheckItem[] } | null>(null), [review, setReview] = useState(info.review), [solved, setSolved] = useState(level.tasks[at]!.solved), [close, setClose] = useState(false), /** What the app can do at this moment. Only React is looked at all the time. */ [live, setLive] = useState<CheckItem[] | null>(null), [told, setTold] = useState(false);
  useStudyTime(web ? "javascript" : sql ? "mysql" : "python");
  // What the code keeps in its localStorage stays from one run to the next, as it would in a browser.
  const kept = useRef<Record<string, string>>({}), keepStore = useCallback((s: Record<string, string>) => { kept.current = s; }, []);
  const [play, setPlay] = useState<JsPlay | null>(() => (js ? { mark: "before", page: jsPage(js, "", { mark: "before" }), ran: false } : null));
  const code = (list: Cell[]) => list.map((c) => c.code.trimEnd()).join(SPLIT), count = useRef(0), nextKey = useRef(100), top = useRef<HTMLDivElement>(null), outRef = useRef<HTMLDivElement>(null);

  // Typing is saved a moment after it stops, and at once when the page is left.
  const keep = useRef({ code: info.code, dirty: false, timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const again = useRef(() => {});
  const save = useCallback(async () => {
    const k = keep.current; clearTimeout(k.timer);
    if (!k.dirty) return;
    k.dirty = false; setSaved("saving");
    const r = await saveDataWork({ id, code: k.code }).catch(() => null);
    if (r?.ok) return setSaved(k.dirty ? "saving" : "saved");
    setSaved("failed"); k.dirty = true;
    if (r) toast.error(r.message, { id: "data-save" }); else k.timer = setTimeout(() => again.current(), 5000);
  }, [id]);
  useEffect(() => {
    again.current = () => void save();
    const k = keep.current, leave = () => { if (document.visibilityState === "hidden") void save(); };
    if (isTrack(track)) void import("@/lib/runner").then((r) => r.warm(track === "sql" ? "mysql" : "python"));
    document.addEventListener("visibilitychange", leave);
    return () => { document.removeEventListener("visibilitychange", leave); clearTimeout(k.timer); if (k.dirty) void saveDataWork({ id, code: k.code }).catch(() => {}); k.dirty = false; };
  }, [save, id, track]);
  const change = (list: Cell[]) => { setCells(list); setClose(false); if (react && !verdict?.v.solved) setVerdict(null); const k = keep.current; k.code = code(list); k.dirty = true; clearTimeout(k.timer); k.timer = setTimeout(() => void save(), 1200); };
  const write = (key: number, text: string) => change(cells.map((c) => (c.key === key ? { ...c, code: text } : c)));

  /** Runs the work, and judges it too when asked. Null means the compiler couldn't be reached, which can't happen to JavaScript: it runs right here. React only has to be loaded once. */
  async function go(judge: boolean, upTo?: number): Promise<{ checks: CheckItem[]; failed: boolean; out: string } | null> {
    if (room.kind === "js") {
      const mine = cells[0]!.code, mark = newMark();
      setPlay({ mark, page: jsPage(room.task, mine, { mark, store: kept.current }), ran: true });
      if (!judge) return { checks: [], failed: false, out: "" };
      const r = await judgeJs(room.task, mine);
      return { checks: r.checks, failed: Boolean(r.error), out: [...r.lines.slice(0, 60), r.error && lineOf(r.error)].filter(Boolean).join("\n") || "Nothing was printed." };
    }
    if (room.kind === "react") {
      const mine = cells[0]!.code, lib = await loadReact().catch(() => null);
      if (!lib) return null;
      if (!judge) return { checks: [], failed: false, out: "" };
      const r = await judgeReact(room.task, mine, lib);
      setLive(r.checks);
      return { checks: r.checks, failed: Boolean(r.error), out: [...r.lines.slice(0, 60), r.error && lineOf(r.error)].filter(Boolean).join("\n") || "Nothing was printed." };
    }
    const runner = await import("@/lib/runner"), mark = `M${crypto.randomUUID().replaceAll("-", "")}`;
    if (room.kind === "sql") {
      const plan = planSql(room.task, room.setup, cells[0]!.code, mark, judge), r = readSql(room.task, plan, plan.script ? await runner.runSql(plan.script) : null, mark, judge);
      if (!r) return null;
      setSqlRun(r);
      return { checks: r.checks ?? [], failed: r.steps.some((s) => s.error), out: r.steps.map((s) => `Line ${s.line}: ${s.error || s.done || `${s.grid?.head.join(" | ")}\n${s.grid?.rows.slice(0, 12).map((x) => x.join(" | ")).join("\n")}`}`).join("\n") };
    }
    const i = upTo ?? cells.findLastIndex((c) => c.code.trim()), cell = cells[i]!, raw = await runner.runPython(pythonScript(room.task, cells.slice(0, i).map((c) => c.code).filter((c) => c.trim()), cell.code, mark, judge)), r = raw && readPython(raw.stdout, raw.stderr, mark);
    if (!r) return null;
    const n = ++count.current;
    setCells((now) => now.map((c) => (c.key === cell.key ? { ...c, out: r, n } : c)));
    return { checks: r.checks ?? [{ label: "The code runs without an error", ok: false, note: r.error }], failed: Boolean(r.error), out: [r.text, r.table && [r.table.columns.join(" | "), ...r.table.rows.slice(0, 12).map((x) => `${x.index} | ${x.values.join(" | ")}`)].join("\n"), r.chart && "A chart was drawn.", r.error].filter(Boolean).join("\n") };
  }
  async function run(i?: number) {
    if (busy) return;
    if (!cells[i ?? 0]!.code.trim()) return void toast.error("This is empty. Write something to run.", { id: "data-run" });
    const mine = code(cells), fresh = !solved && Boolean(tight(mine)) && tight(mine) !== tight(info.starter);
    setBusy("run"); setActive(i === undefined ? null : cells[i]!.key); setClose(false); if (web) setSide("result"); if (react) app.restart();
    const r = await go(fresh, i).catch(() => null);
    // A right answer counts as soon as it runs. Many people read the output, see that it is right and move on, and their work was never marked. A wrong one is only a try-out: nothing is written down.
    const right = fresh && r && !r.failed && r.checks.length > 0 && r.checks.every((c) => c.ok);
    if (right) await mark(mine, r.checks, true);
    setBusy(""); setActive(null);
    if (!r) return runnerFailed();
    setClose(fresh && !right && !r.failed);
    if (sql) outRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /** Sends the answer to be written down, and shows what came back. */
  async function mark(mine: string, checks: CheckItem[], ran = false) {
    const s = await judgeDataWork({ id, code: mine, checks: checks.map((c) => c.ok) }).catch(() => OFFLINE);
    if (!s.ok) return void toast.error(s.message);
    if (keep.current.code === mine) { clearTimeout(keep.current.timer); keep.current.dirty = false; } setSaved("saved");
    setVerdict({ v: s.data!, checks }); setReview(null); setClose(false);
    if (s.data!.solved) { setSolved(true); if (ran) { top.current?.scrollTo({ top: 0, behavior: "smooth" }); toast.success(s.data!.earned ? `Solved. You earned ${s.data!.earned} points.` : "Solved"); } }
  }
  async function check() {
    const mine = code(cells);
    if (busy) return;
    if (!tight(mine) || tight(mine) === tight(info.starter)) return void toast.error("Write your answer first, then check it.", { id: "data-run" });
    setBusy("check"); setTold(true); setSide("task"); top.current?.scrollTo({ top: 0, behavior: "smooth" });
    const r = await go(true).catch(() => null);
    if (!r) { setBusy(""); return runnerFailed(); }
    await mark(mine, r.checks); setBusy("");
  }
  /**
   * Looks at a React app by itself, whenever it stands and nobody is typing. A right answer counts at once, as it does with Run.
   * Where one look takes long, on a slow phone, it stops doing that, and Check does it.
   */
  const watching = useRef({ on: false, slow: false, /** A newer app came while the last one was still being looked at. */ missed: false }), look = useRef((_: string) => {});
  async function watch(mine: string) {
    const w = watching.current;
    if (w.on) w.missed = true;
    if (!react || busy || w.on || w.slow || tight(mine) === tight(info.starter)) return;
    w.on = true; const from = performance.now(), r = await go(true).catch(() => null);
    w.on = false; w.slow = performance.now() - from > 4000;
    if (w.missed) { w.missed = false; return look.current(keep.current.code); }
    if (!r || keep.current.code !== mine || solved || r.failed || !r.checks.every((c) => c.ok)) return;
    setBusy("check"); await mark(mine, r.checks, true); setBusy("");
  }
  async function explain() {
    if (busy) return;
    setBusy("review");
    const r = await go(true).catch(() => null);
    if (!r) { setBusy(""); return runnerFailed(); }
    const missed = r.checks.filter((c) => !c.ok).map((c) => c.label), s = await reviewDataWork({ id, code: code(cells), out: `${r.out.slice(0, 6500)}\n\n${missed.length ? `Checks that did not pass: ${missed.join("; ")}` : "Every check passed."}`, ran: r.failed ? "failed" : "ok" }).catch(() => OFFLINE); setBusy("");
    if (!s.ok) return void toast.error(s.message);
    setReview(s.data!);
  }
  function reset() {
    const old = cells;
    change(single ? [{ key: ++nextKey.current, code: info.starter, out: null, n: 0 }] : toCells(info.starter).map((c) => ({ ...c, key: ++nextKey.current }))); setSqlRun(null); keepStore({}); setLive(null); setTold(false); app.restart(true); if (js) setPlay({ mark: newMark(), page: jsPage(js, "", { mark: "before" }), ran: false });
    toast("Back to the starting code", { action: { label: "Undo", onClick: () => change(old) } });
  }

  const app = useLiveApp({ code: cells[0]!.code, css: react?.task.css ?? "", api: react?.task.api, off: !react, onUp: (mine) => look.current(mine) });
  useEffect(() => { look.current = (mine) => void watch(mine); });
  const notYet = close && !busy && <p className="flex gap-2.5 rounded-xl bg-gold-soft px-3.5 py-3"><Bulb aria-hidden className="mt-0.5 size-5 shrink-0 text-gold" /><span>It runs, but this question isn’t solved yet. Press <strong className="font-semibold">Check</strong> to see what is missing.</span></p>;
  const onward = verdict && <Onward v={verdict.v} track={track} />;
  const step = (by: number) => { const t = level.tasks[at + by]; return t ? <Link href={`${trackHref(track)}/${t.id}`} aria-label={`${by < 0 ? "Previous" : "Next"} question: ${t.title}`} title={t.title} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink">{by < 0 ? <ArrowLeft aria-hidden className="size-5" /> : <ArrowRight aria-hidden className="size-5" />}</Link> : <span aria-hidden className="size-11" />; };
  return (
    <div data-workspace="fit" className="flex h-[calc(100dvh-10.5rem-var(--strip,0rem))] min-h-[30rem] flex-col lg:h-[calc(100dvh-2rem-var(--strip,0rem))]">
      <header className="mb-3 flex items-center gap-2 sm:gap-3">
        <Link href={trackHref(track)} aria-label="All levels" title="All levels" className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink max-lg:hidden"><ArrowLeft className="size-5" aria-hidden /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg sm:text-xl">{info.title}</h1>
          <p className="num flex items-center gap-1.5 text-sm whitespace-nowrap text-muted" aria-live="polite"><span>Level {level.number}<span className="max-sm:hidden">: {level.name}</span></span><span aria-hidden className="text-line-strong">·</span>{saved === "failed" ? <><CloudOff aria-hidden className="size-4 text-danger" />Not saved yet</> : saved === "saving" ? "Saving" : saved === "saved" ? <><Check aria-hidden className="size-4 text-brand" />Saved</> : `${level.points} points`}</p>
        </div>
        <CodeLookButton className="max-sm:hidden" /><FocusButton />
        {single && !react && <Button variant="secondary" className={js ? "max-sm:px-3" : "max-lg:hidden"} onClick={() => void run()} disabled={Boolean(busy)}><Play filled aria-hidden />{busy === "run" ? "Running" : "Run"}</Button>}
        <Button onClick={() => void check()} disabled={Boolean(busy)} className="sm:min-w-24">{busy === "check" ? "Checking" : "Check"}</Button>
      </header>
      <div role="group" aria-label="Show" className="mb-3 flex rounded-xl bg-sunken p-1 lg:hidden">{(web ? ([["task", "Question"], ["code", "Code"], ["result", react ? "App" : "Result"]] as const) : ([["task", "Question"], ["code", sql ? "SQL" : "Notebook"]] as const)).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cx("min-h-11 flex-1 rounded-lg font-medium transition-colors", side === k ? "bg-surface text-ink shadow-sm" : "text-muted")}>{label}</button>)}</div>

      <div className="flex min-h-0 flex-1 gap-4">
        <section aria-label="Question" className={cx("flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex lg:shrink-0", react ? "lg:w-[22rem] 2xl:w-[26rem]" : "lg:w-[25rem] xl:w-[29rem]", side === "task" ? "flex w-full" : "hidden")}>
          <div ref={top} className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5">
            {(busy === "check" || busy === "review" || verdict || review) && <div aria-live="polite" className="space-y-5 border-b border-line pb-6">
              {busy === "check" ? <Busy>Running and checking your answer</Busy> : verdict && <Verdict {...verdict} track={track} />}
              {busy === "review" ? <Busy>Reading your code. It takes a few seconds.</Busy> : review ? <div className={cx(verdict && "border-t border-line pt-5")}><ReviewBody review={review} /></div> : null}
              {hasAi && verdict && !busy && !review && <Button variant="secondary" className="w-full" onClick={() => void explain()}><Sparkle aria-hidden />{verdict.v.solved ? "How can I write this better?" : "Explain what is wrong"}</Button>}
            </div>}
            <div><p className="num mb-1.5 flex items-center gap-2 text-sm text-muted">Question {at + 1} of {level.tasks.length}{solved && <span className="inline-flex items-center gap-1 text-brand-strong"><Check filled aria-hidden className="size-4" />Solved</span>}</p><p className="text-[1.0625rem] leading-relaxed"><Say text={info.ask} /></p></div>
            {react && !verdict && busy !== "check" && <Goals labels={react.task.checks.map((c) => c.label)} live={live} told={told} />}
            <Hints hints={info.hints} />
            <Source room={room} />
            {level.read && <p className="text-sm text-muted">New to this? Read <Link href={level.read.href} className="font-medium text-brand-strong underline underline-offset-3">{level.read.label}</Link> first.</p>}
            <p className="text-sm text-muted">Want to try things without marks? Open the <Link href={playHref(track)} className="font-medium text-brand-strong underline underline-offset-3">playground</Link>.</p>
          </div>
          <nav aria-label="Questions in this level" className="flex items-center justify-between border-t border-line px-1.5 py-1">{step(-1)}<ol className="flex items-center gap-1.5">{level.tasks.map((t, i) => <li key={t.id} aria-current={i === at ? "step" : undefined} className={cx("h-2 rounded-full transition-all", i === at ? "w-5" : "w-2", t.solved || (i === at && solved) ? "bg-brand" : i === at ? "bg-brand-mid" : "bg-line-strong/50")}><span className="sr-only">Question {i + 1}{t.solved && ", solved"}</span></li>)}</ol>{step(1)}</nav>
        </section>

        <section aria-label={web ? "Your code" : sql ? "SQL editor" : "Notebook"} className={cx("min-h-0 min-w-0 flex-1 flex-col lg:flex", side === "task" ? "hidden" : "flex")}>
          {js && play && <div className="flex min-h-0 flex-1 flex-col lg:gap-4">
            <div className={cx("min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex lg:flex-[3]", side === "code" ? "flex" : "hidden")}>
              <div className={cx("min-h-0 flex-1", paper)}><CodeArea lang="javascript" file="script.js" label="Your JavaScript" value={cells[0]!.code} onChange={(v) => write(cells[0]!.key, v)} onRun={() => void run()} maxLength={30_000} /></div>
              <div className="flex min-h-12 items-center justify-between gap-2 border-t border-line px-3"><span className="font-mono text-sm text-muted">script.js</span><Button variant="quiet" size="sm" className="min-h-11!" onClick={reset}><RefreshCw aria-hidden />Start again</Button></div>
            </div>
            <section aria-label="Result" className={cx("isolate min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex lg:flex-[2]", side === "result" ? "flex" : "hidden")}>
              <div className="flex min-h-11 items-center gap-2 border-b border-line px-4"><h2 className="flex-1 text-base">{js.html ? "Page" : "Console"}</h2>{js.html && !play.ran && <p className="text-sm text-muted">Before your code runs</p>}</div>
              {notYet && <div className="border-b border-line p-3">{notYet}</div>}
              {/* On a phone the way on is in another tab, so it is here too. */}
              {verdict?.v.solved && !busy && <div className="border-b border-line p-3 lg:hidden">{onward}</div>}
              <JsStage key={play.mark} play={play} page={Boolean(js.html)} onStore={keepStore} />
            </section>
          </div>}
          {react && <div className="flex min-h-0 flex-1 flex-col lg:gap-4 xl:flex-row">
            <div className={cx("min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex", side === "code" ? "flex" : "hidden")}>
              <ReactFiles live={app} code={cells[0]!.code} onCode={(v) => write(cells[0]!.key, v)} css={react.task.css} onRun={() => void run()} foot={<div className="flex min-h-12 items-center border-t border-line px-3"><p className="text-sm text-muted">Your app follows while you type</p><Button variant="quiet" size="sm" className="ml-auto min-h-11!" onClick={reset}><RefreshCw aria-hidden />Start again</Button></div>} />
            </div>
            <section aria-label="Your app" className={cx("isolate min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex xl:w-[23rem] xl:flex-none 2xl:w-[27rem]", side === "result" ? "flex" : "hidden")}>
              <ReactPreview live={app} goal={react.goal} css={react.task.css} fresh={tight(cells[0]!.code) === tight(info.starter)}>{(notYet || (verdict?.v.solved && !busy)) && <div className="border-b border-line p-3 lg:hidden">{notYet || onward}</div>}</ReactPreview>
            </section>
          </div>}
          {sql ? <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
            <div className={cx("min-h-0 flex-[3]", paper)}><CodeArea lang="mysql" file="answer.sql" label="Your SQL" value={cells[0]!.code} onChange={(v) => write(cells[0]!.key, v)} onRun={() => void run()} maxLength={30_000} words={{ tables: room.kind === "sql" ? room.tables : [] }} /></div>
            <div className="flex min-h-13 items-center gap-2 border-y border-line px-3 py-1"><h2 className="flex-1 text-base">Output</h2><Button variant="quiet" size="sm" className="min-h-11!" onClick={reset}><RefreshCw aria-hidden />Start again</Button><Button variant="secondary" size="sm" className="min-h-11! lg:hidden" onClick={() => void run()} disabled={Boolean(busy)}><Play filled aria-hidden />{busy === "run" ? "Running" : "Run"}</Button></div>
            <div ref={outRef} aria-live="polite" aria-busy={busy === "run"} className={cx("min-h-0 flex-[2] overflow-y-auto overscroll-contain p-4 transition-opacity", busy && "opacity-60")}>{sqlRun ? <div className="space-y-4">{notYet}<SqlOut run={sqlRun} /></div> : <p className="text-muted">{busy ? "Starting MySQL. The first run takes a few seconds." : <>Press Run to see what your SQL does<span className="max-lg:hidden">, or use Ctrl and Enter</span>.</>}</p>}</div>
          </div> : !web && <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2">
            {cells.map((c, i) => (
              <div key={c.key} className="overflow-hidden rounded-2xl border border-line bg-surface focus-within:border-brand-mid">
                <div className="flex min-h-12 items-center gap-1 border-b border-line pr-1.5 pl-2">
                  <Button variant="quiet" size="sm" className="min-h-11!" onClick={() => void run(i)} disabled={Boolean(busy)}><Play filled aria-hidden className={cx(busy === "run" && active === c.key && "animate-pulse")} />{busy === "run" && active === c.key ? "Running" : "Run"}</Button>
                  <span className="num flex-1 font-mono text-sm text-muted">[{c.n || " "}]</span>
                  {cells.length > 1 && <Button variant="quiet" size="sm" className="min-h-11! text-muted!" aria-label={`Delete cell ${i + 1}`} onClick={() => { const old = cells; change(cells.filter((x) => x.key !== c.key)); toast("Cell deleted", { action: { label: "Undo", onClick: () => change(old) } }); }}><Trash2 aria-hidden /></Button>}
                </div>
                <div className={cx("min-h-24", paper)}><CodeArea notebook lang="python" file="cell.py" label={`Cell ${i + 1}`} value={c.code} onChange={(v) => write(c.key, v)} onRun={() => void run(i)} maxLength={20_000} words={room.kind === "python" ? wordsFor(room.file, cells.filter((x) => x !== c).map((x) => x.code), Boolean(room.task.plot), room.task.fresh) : undefined} /></div>
                {c.out && <div aria-live="polite" className={cx("border-t border-line p-4 transition-opacity", busy === "run" && active === c.key && "opacity-60")}><CellOut out={c.out} /></div>}
              </div>
            ))}
            {notYet}
            <div className="flex flex-wrap items-center gap-2"><Button variant="secondary" size="sm" className="min-h-11!" onClick={() => change([...cells, { key: ++nextKey.current, code: "", out: null, n: 0 }])}><Plus aria-hidden />Add cell</Button><Button variant="quiet" size="sm" className="min-h-11!" onClick={reset}><RefreshCw aria-hidden />Start again</Button><p className="text-sm text-muted max-lg:hidden">Shift and Enter runs a cell. The cells above it run first.</p></div>
          </div>}
        </section>
      </div>
    </div>
  );
}
