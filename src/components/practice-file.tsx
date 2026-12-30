import { PRACTICE_FILE, PRACTICE_MADE, PRACTICE_SETS, type PracticeSet } from "@/lib/data-lab/practice-file";
import { Download } from "./icons";
import { Badge, buttonClass, Panel } from "./ui";

const code = "overflow-x-auto rounded-xl bg-sunken px-3.5 py-3 font-mono text-sm leading-relaxed", line = "flex min-h-11 items-center gap-3 py-2";
const HOW: [string, React.ReactNode][] = [
  ["MySQL Workbench", <>Choose <b>File</b>, then <b>Open SQL Script</b>, and pick the file. Press the lightning button.</>],
  ["Command line", <>Type <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-[0.92em] break-all">SOURCE C:/Users/you/Downloads/codecitadel-sql-practice.sql;</code> with your own folder.</>],
  ["phpMyAdmin", <>Open <b>Import</b>, pick the file and press <b>Go</b>.</>],
];

function Set({ s, number }: { s: PracticeSet; number: number }) {
  const made = PRACTICE_MADE.tables[s.table]!;
  return (
    <details className="group/set border-t border-line">
      <summary className="flex min-h-16 items-center gap-3.5 px-4 py-3 transition-colors hover:bg-sunken sm:px-6">
        <span aria-hidden className="num grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand-strong">{number}</span>
        <span className="min-w-0 flex-1"><span role="heading" aria-level={3} className="block font-semibold">{s.title}</span><span className="block text-sm text-muted"><code className="font-mono">{s.table}</code>, <span className="num">{made.count} rows, {s.columns.length} columns</span></span></span>
      </summary>
      <div className="px-4 pb-5 sm:px-6">
        <p className="max-w-[65ch] text-muted">{s.about}</p>
        <div tabIndex={0} role="region" aria-label={`The first rows of ${s.table}`} className="mt-3 overflow-x-auto overscroll-x-contain rounded-xl border border-line">
          <table className="min-w-full border-collapse text-sm"><thead><tr>{s.columns.map(([n, t]) => <th key={n} scope="col" className="bg-sunken px-3 py-2 text-left font-medium whitespace-nowrap">{n}<span className="block font-normal text-muted">{t.split(" ")[0]!.toLowerCase()}</span></th>)}</tr></thead>
            <tbody className="num">{made.sample.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className={`px-3 py-1.5 whitespace-nowrap ${c === "NULL" ? "text-muted" : ""}`}>{c}</td>)}</tr>)}</tbody></table>
        </div>
        <h4 className="mt-5 font-semibold">{s.questions.length} questions, easy to hard</h4>
        <ol className="mt-1 divide-y divide-line">{s.questions.map((q, i) => { const a = made.answers[i]!; return (
          <li key={q.ask} className="py-3">
            <div className="flex items-start gap-3"><span className="num w-5 shrink-0 text-muted">{i + 1}</span><div className="min-w-0 flex-1">
              <p>{q.ask}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted"><Badge>{q.topic}</Badge><span className="num">You should get {a.rows} {a.rows === 1 ? "row" : "rows"}{a.first && <>. The first one: {a.first}</>}</span></p>
              <details><summary className={`${line} w-fit text-sm font-medium text-brand-strong`}>Show the answer</summary><pre className={code} tabIndex={0}>{q.sql}</pre>{q.tip && <p className="mt-2 text-sm text-muted">{q.tip}</p>}</details>
            </div></div>
          </li>); })}</ol>
      </div>
    </details>
  );
}

/** One file with five tables for a student's own MySQL, what is in it, and questions with answers. */
export function PracticeFile() {
  const rows = Object.values(PRACTICE_MADE.tables).reduce((n, t) => n + t.count, 0), questions = PRACTICE_SETS.reduce((n, s) => n + s.questions.length, 0);
  return (
    <Panel className="mb-8 overflow-hidden"><section aria-labelledby="practice-file" id="file" className="scroll-mt-20">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 p-4 sm:p-6">
        <div className="min-w-0 flex-1 basis-80"><h2 id="practice-file" className="text-xl">Practise in your own MySQL</h2><p className="mt-1 max-w-[62ch] text-muted">Five tables in one file, <span className="num">{rows.toLocaleString("en-IN")}</span> rows in all, with <span className="num">{questions}</span> questions: from SELECT and WHERE to wildcards, ORDER BY, LIMIT and OFFSET.</p></div>
        <div className="max-sm:w-full"><a href={PRACTICE_FILE} download className={buttonClass("secondary", "md", "max-sm:w-full")}><Download aria-hidden />Download the .sql file</a><p className="num mt-1.5 text-center text-sm text-muted">{Math.round(PRACTICE_MADE.bytes / 1024)} kB, for MySQL</p></div>
      </div>
      <details className="border-t border-line"><summary className="flex min-h-13 items-center px-4 py-2 font-medium transition-colors hover:bg-sunken sm:px-6"><span className="flex-1">How to open it</span></summary>
        <div className="px-4 pb-5 sm:px-6"><ul className="space-y-3">{HOW.map(([name, what]) => <li key={name}><p className="font-medium">{name}</p><p className="text-muted">{what}</p></li>)}</ul><p className="mt-4 max-w-[62ch] text-muted">It makes a database of its own, <code className="font-mono text-ink">citadel_practice</code>, and leaves everything else alone. Broke something? Run the file again, and everything is new.</p></div></details>
      {PRACTICE_SETS.map((s, i) => <Set key={s.table} s={s} number={i + 1} />)}
    </section></Panel>
  );
}
