"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { rowsOf, type DatasetId, type DatasetSpec, type KitTable, type TrackId } from "@/lib/data-lab";
import { pythonScript, readPython, type PythonRun } from "@/lib/data-lab/python-run";
import { planSql, readSql, type SqlRun } from "@/lib/data-lab/sql-run";
import { plural } from "@/lib/format";
import { runnerFailed } from "./checks";
import { CodeArea } from "./code-area";
import { useCodeLook } from "./code-look";
import { CodeLookButton } from "./code-look-button";
import { CellOut, DataTable, SqlOut, wordsFor } from "./data-room";
import { FocusButton } from "./focus";
import { ArrowLeft, Database, Play, Plus, Trash2 } from "./icons";
import Link from "./link";
import { Button, cx } from "./ui";

type Idea = [label: string, code: string];
const SQL_IDEAS: Idea[] = [
  ["See all students", "SELECT * FROM students;"], ["Courses, costly first", "SELECT name, fee\nFROM courses\nORDER BY fee DESC;"], ["Students in each city", "SELECT city, COUNT(*) AS students\nFROM students\nGROUP BY city;"],
  ["Who took which course", "SELECT s.name, c.name AS course, e.marks\nFROM enrollments e\nJOIN students s ON s.id = e.student_id\nJOIN courses c ON c.id = e.course_id;"], ["Money each month", "SELECT DATE_FORMAT(paid_on, '%Y-%m') AS month, SUM(amount) AS total\nFROM payments\nGROUP BY month\nORDER BY month;"],
  ["Delete everyone in Indore?", "-- Go on, nothing can break. The next run starts fresh.\nDELETE FROM payments;\nDELETE FROM enrollments;\nUPDATE students SET referred_by = NULL;\nDELETE FROM students WHERE city = 'Indore';\n\nSELECT * FROM students;"],
];
const PY_IDEAS: Partial<Record<DatasetId, Idea[]>> = {
  students: [["Look at the top", "df.head()"], ["Best in Python", "df.sort_values('python', ascending=False).head(3)"], ["Morning or evening?", "df.groupby('batch')[['python', 'sql', 'stats']].mean()"], ["Draw the marks", "plt.barh(df['name'], df['python'])\nplt.title('Python marks')"]],
  orders: [["Look at the top", "df.head()"], ["Orders in each city", "df['city'].value_counts()"], ["Money from each category", "df['total'] = df['price'] * df['qty']\ndf.groupby('category')['total'].sum()"], ["Draw it", "df['total'] = df['price'] * df['qty']\ndf.groupby('city')['total'].sum().plot(kind='bar', rot=0, title='Money from each city')"]],
  sales: [["Look at it all", "df"], ["Profit each month", "df['profit'] = df['revenue'] - df['cost']\ndf[['month', 'profit']]"], ["Draw the revenue", "plt.plot(df['month'], df['revenue'], marker='o')\nplt.title('Revenue')"]],
  signups: [["See the mess", "df"], ["Count the gaps", "df.isna().sum()"], ["Tidy the names", "df['name'].str.strip().str.title()"], ["Remove the repeats", "df.drop_duplicates()"]],
};
type Cell = { key: number; code: string; out: PythonRun | null; n: number };

/** A place to try things. No question, no marks, nothing saved, and the data is fresh on every run. */
export function DataPlay({ track, setup, tables, files, drawing }: { track: TrackId; setup: string; tables: KitTable[]; files: DatasetSpec[]; drawing: React.ReactNode }) {
  const { dark } = useCodeLook(), paper = cx("bg-surface text-ink", dark && "dark");
  const sql = track === "sql", [file, setFile] = useState(files[0]!.id), chosen = files.find((f) => f.id === file)!, ideas = sql ? SQL_IDEAS : PY_IDEAS[file] ?? [];
  const [cells, setCells] = useState<Cell[]>([{ key: 0, code: sql ? "SELECT * FROM students;" : "df.head()", out: null, n: 0 }]), [ran, setRan] = useState<SqlRun | null>(null), [busy, setBusy] = useState<number | null>(null), [side, setSide] = useState<"data" | "code">("code"), next = useRef(1), count = useRef(0);
  useEffect(() => { void import("@/lib/runner").then((r) => r.warm(sql ? "mysql" : "python")); }, [sql]);
  const write = (key: number, code: string) => setCells((now) => now.map((c) => (c.key === key ? { ...c, code } : c)));
  async function run(list: Cell[], i: number) {
    const cell = list[i]!;
    if (busy !== null) return;
    if (!cell.code.trim()) return void toast.error("This is empty. Write something to run.", { id: "data-run" });
    setBusy(cell.key);
    try {
      const runner = await import("@/lib/runner"), mark = `M${crypto.randomUUID().replaceAll("-", "")}`;
      if (sql) { const task = { kit: "institute" as const, checks: [] }, plan = planSql(task, setup, cell.code, mark, false), r = readSql(task, plan, plan.script ? await runner.runSql(plan.script) : null, mark, false); if (r) setRan(r); else runnerFailed(); }
      else { const raw = await runner.runPython(pythonScript({ dataset: file, plot: true, check: "" }, list.slice(0, i).map((c) => c.code).filter((c) => c.trim()), cell.code, mark, false)), r = raw && readPython(raw.stdout, raw.stderr, mark), n = ++count.current; if (r) setCells((now) => now.map((c) => (c.key === cell.key ? { ...c, out: r, n } : c))); else runnerFailed(); }
    } catch { runnerFailed(); }
    setBusy(null);
  }
  /** Puts an idea into an empty cell, or a new one, and runs it. */
  function take(code: string) {
    if (busy !== null) return;
    setSide("code");
    const last = cells.at(-1)!, list = sql ? [{ ...cells[0]!, code }] : last.code.trim() && last.n ? [...cells, { key: next.current++, code, out: null, n: 0 }] : cells.map((c) => (c === last ? { ...c, code } : c));
    setCells(list); void run(list, list.length - 1);
  }
  const pick = (id: DatasetId) => { setFile(id); setCells([{ key: next.current++, code: "df.head()", out: null, n: 0 }]); };
  return (
    <div data-workspace="fit" className="flex h-[calc(100dvh-10.5rem)] min-h-[30rem] flex-col lg:h-[calc(100dvh-2rem)]">
      <header className="mb-3 flex items-center gap-2 sm:gap-3">
        <Link href={`/data-lab/${track}`} aria-label="All levels" title="All levels" className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink max-lg:hidden"><ArrowLeft className="size-5" aria-hidden /></Link>
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg sm:text-xl">{sql ? "SQL playground" : "Python playground"}</h1><p className="truncate text-sm text-muted">No marks, nothing saved, nothing to break</p></div>
        <CodeLookButton className="max-sm:hidden" /><FocusButton />{sql && <Button onClick={() => void run(cells, 0)} disabled={busy !== null} className="min-w-24"><Play filled aria-hidden />{busy !== null ? "Running" : "Run"}</Button>}
      </header>
      <div role="group" aria-label="Show" className="mb-3 flex rounded-xl bg-sunken p-1 lg:hidden">{([["data", sql ? "Tables" : "Data"], ["code", sql ? "SQL" : "Notebook"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cx("min-h-11 flex-1 rounded-lg font-medium transition-colors", side === k ? "bg-surface text-ink shadow-sm" : "text-muted")}>{label}</button>)}</div>
      <div className="flex min-h-0 flex-1 gap-4">
        <section aria-label="Your data" className={cx("min-h-0 space-y-6 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-4 sm:p-5 lg:block lg:w-[25rem] lg:shrink-0 xl:w-[29rem]", side === "data" ? "block w-full" : "hidden")}>
          <div><h2 className="text-base">Try one of these</h2><ul className="mt-2.5 flex flex-wrap gap-2">{ideas.map(([label, code]) => <li key={label}><button type="button" onClick={() => take(code)} disabled={busy !== null} className="min-h-11 rounded-full bg-brand-soft px-4 text-left font-medium text-brand-strong transition-colors hover:bg-brand-pale disabled:opacity-60">{label}</button></li>)}</ul></div>
          {sql ? <div><h2 className="flex items-center gap-2 text-base"><Database aria-hidden className="size-5 text-brand" />Five tables from an institute</h2>
            <div className="mt-3 space-y-2">{tables.map((t, i) => <details key={t.name} open={i === 1} className="overflow-hidden rounded-xl border border-line"><summary className="flex min-h-11 items-center gap-2 px-3.5"><code className="font-mono font-medium">{t.name}</code><span className="num text-sm text-muted">{plural(t.rows.length, "row")}</span></summary><div className="border-t border-line p-3"><DataTable head={t.columns.map((c) => c.name)} rows={t.rows} /></div></details>)}</div>
            <details className="mt-2 overflow-hidden rounded-xl border border-line"><summary className="flex min-h-11 items-center px-3.5 font-medium">How they are connected</summary><div className="border-t border-line p-3">{drawing}</div></details></div>
          : <div><h2 className="flex items-center gap-2 text-base"><Database aria-hidden className="size-5 text-brand" />Pick a file</h2>
            <div role="group" aria-label="File" className="mt-2.5 grid grid-cols-2 gap-2">{files.map((f) => <button key={f.id} type="button" aria-pressed={f.id === file} onClick={() => pick(f.id)} disabled={busy !== null} className={cx("min-h-11 rounded-xl border-2 px-3 py-2 text-left font-mono text-sm transition-colors", f.id === file ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted hover:border-line-strong")}>{f.filename}</button>)}</div>
            <p className="mt-4 mb-2 text-sm text-muted">{chosen.about} It is loaded as <code className="font-mono text-ink">df</code>.</p><DataTable head={rowsOf(chosen.csv)[0]!} rows={rowsOf(chosen.csv).slice(1)} /></div>}
        </section>
        <section aria-label={sql ? "SQL editor" : "Notebook"} className={cx("min-h-0 min-w-0 flex-1 flex-col lg:flex", side === "code" ? "flex" : "hidden")}>
          {sql ? <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface"><div className={cx("min-h-0 flex-[2]", paper)}><CodeArea lang="mysql" file="play.sql" label="Your SQL" value={cells[0]!.code} onChange={(v) => write(cells[0]!.key, v)} onRun={() => void run(cells, 0)} maxLength={30_000} words={{ tables }} /></div>
            <h2 className="border-y border-line px-4 py-2.5 text-base">Output</h2><div aria-live="polite" aria-busy={busy !== null} className={cx("min-h-0 flex-[3] overflow-y-auto overscroll-contain p-4 transition-opacity", busy !== null && "opacity-60")}>{ran ? <SqlOut run={ran} /> : <p className="text-muted">{busy !== null ? "Starting MySQL. The first run takes a few seconds." : "Press Run and see what comes back."}</p>}</div></div>
          : <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2">{cells.map((c, i) => (
            <div key={c.key} className="overflow-hidden rounded-2xl border border-line bg-surface focus-within:border-brand-mid">
              <div className="flex min-h-12 items-center gap-1 border-b border-line pr-1.5 pl-2"><Button variant="quiet" size="sm" className="min-h-11!" onClick={() => void run(cells, i)} disabled={busy !== null}><Play filled aria-hidden className={cx(busy === c.key && "animate-pulse")} />{busy === c.key ? "Running" : "Run"}</Button><span className="num flex-1 font-mono text-sm text-muted">[{c.n || " "}]</span>{cells.length > 1 && <Button variant="quiet" size="sm" className="min-h-11! text-muted!" aria-label={`Delete cell ${i + 1}`} disabled={busy !== null} onClick={() => setCells(cells.filter((x) => x.key !== c.key))}><Trash2 aria-hidden /></Button>}</div>
              <div className={cx("min-h-24", paper)}><CodeArea notebook lang="python" file="cell.py" label={`Cell ${i + 1}`} value={c.code} onChange={(v) => write(c.key, v)} onRun={() => void run(cells, i)} maxLength={20_000} words={wordsFor(chosen, cells.filter((x) => x !== c).map((x) => x.code), true)} /></div>
              {c.out && <div aria-live="polite" className={cx("border-t border-line p-4 transition-opacity", busy === c.key && "opacity-60")}><CellOut out={c.out} /></div>}
            </div>))}
            <Button variant="secondary" size="sm" className="min-h-11!" onClick={() => setCells([...cells, { key: next.current++, code: "", out: null, n: 0 }])}><Plus aria-hidden />Add cell</Button></div>}
        </section>
      </div>
    </div>
  );
}
