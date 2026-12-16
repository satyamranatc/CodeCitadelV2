import { grids } from "../sql-result";
import type { Grid } from "../notes-types";
import type { CheckItem, SqlTask } from ".";

export interface Statement { text: string; line: number }
/** Cuts a script at its semicolons, leaving alone those inside quotes and comments. */
export function splitSql(sql: string): Statement[] {
  const out: Statement[] = []; let text = "", line = 1, start = 0, i = 0;
  const end = () => { if (text.trim()) out.push({ text: text.trim(), line: start }); text = ""; start = 0; };
  while (i < sql.length) {
    const note = /^(?:--(?=\s|$)[^\n]*|#[^\n]*|\/\*[\s\S]*?(?:\*\/|$))/.exec(sql.slice(i))?.[0], said = note ?? /^(?:'(?:[^'\\]|\\[\s\S]|'')*'?|"(?:[^"\\]|\\[\s\S]|"")*"?|`[^`]*`?)/.exec(sql.slice(i))?.[0] ?? sql[i]!;
    if (said === ";") end();
    else if (note) text += " ";
    else { if (!start && said.trim()) start = line; text += said; }
    line += said.split("\n").length - 1; i += said.length;
  }
  end();
  return out;
}

/** What happened to one statement. `ran` is its place among those sent to MySQL. */
interface Step extends Statement { ran?: number; grid?: Grid; done?: string; error?: string }
export interface SqlPlan { steps: Step[]; script: string | null; dbs: string[]; using: string | null }
const name = (s: string) => s.replaceAll("`", "");
/**
 * The compiler gives everyone one ready-made database and refuses CREATE DATABASE. So the lab keeps track of databases itself, with MySQL's own
 * messages, and everything else runs on real MySQL. `mark` is new each time, so a script can't print a result of its own making.
 */
export function planSql(task: Pick<SqlTask, "kit" | "checks" | "want">, setup: string, sql: string, mark: string, judge: boolean): SqlPlan {
  const home = task.kit === "server" ? null : task.kit === "institute" ? "institute" : "school", dbs = new Set(home ? [home] : []), steps: Step[] = [], send: string[] = [];
  let using: string | null = home;
  for (const s of splitSql(sql)) {
    const step: Step = { ...s }; let m: RegExpExecArray | null; steps.push(step);
    if ((m = /^create\s+(?:database|schema)\s+(if\s+not\s+exists\s+)?(`[^`]+`|\w+)\s*$/i.exec(s.text))) {
      const n = name(m[2]!);
      if (dbs.has(n) && !m[1]) step.error = `ERROR 1007 (HY000): Can't create database '${n}'; database exists`; else { dbs.add(n); step.done = `Database ${n} created`; }
    } else if ((m = /^drop\s+(?:database|schema)\s+(if\s+exists\s+)?(`[^`]+`|\w+)\s*$/i.exec(s.text))) {
      const n = name(m[2]!);
      if (!dbs.has(n) && !m[1]) step.error = `ERROR 1008 (HY000): Can't drop database '${n}'; database doesn't exist`; else { dbs.delete(n); if (using === n) using = null; step.done = `Database ${n} removed`; }
    } else if ((m = /^use\s+(`[^`]+`|\w+)\s*$/i.exec(s.text))) {
      const n = name(m[1]!);
      if (dbs.has(n)) { using = n; step.done = `Now using ${n}`; } else step.error = `ERROR 1049 (42000): Unknown database '${n}'`;
    } else if (/^show\s+(databases|schemas)\s*$/i.test(s.text)) step.grid = { head: ["Database"], rows: [...dbs, "information_schema"].sort().map((d) => [d]) };
    else if (/^select\s+(database|schema)\s*\(\s*\)\s*$/i.test(s.text)) step.grid = { head: ["DATABASE()"], rows: [[using ?? "NULL"]] };
    else if (!using && /^(create|alter|drop|truncate|insert|replace|update|delete|desc|describe|show\s+tables)\b|\bfrom\b/i.test(s.text)) step.error = "ERROR 1046 (3D000): No database selected";
    else { step.ran = send.length; send.push(using ? s.text.replace(new RegExp(`(^|[\\s(,])\`?${using}\`?\\.(?=[\`\\w])`, "g"), "$1") : s.text); }
    if (step.error) break;
  }
  const ok = !steps.some((s) => s.error), tests = judge && ok ? task.checks.flatMap((c, i) => (c.test ?? c.gone ? [`SELECT '${mark}' AS k, 'check' AS what, ${i} AS n, (${c.test ?? `(SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = '${c.gone}') = 0`}) AS ok;`] : [])) : [], want = judge && ok && task.want;
  const script = send.length || tests.length || want ? [...(setup ? [setup] : []), `SELECT '${mark}' AS k, 'start' AS what, 0 AS n, 0 AS ok;`, ...send.map((s, i) => `${s}\n;\nSELECT '${mark}' AS k, 'ran' AS what, ${i} AS n, ROW_COUNT() AS ok;`), ...tests, ...(want ? [`SELECT '${mark}' AS k, 'want' AS what, 0 AS n, 0 AS ok;`, `${want};`] : [])].join("\n") : null;
  return { steps, script, dbs: [...dbs], using };
}

export interface SqlRun { steps: { line: number; text: string; grid: Grid | null; done: string; error: string }[]; checks: CheckItem[] | null }
const VERB: [RegExp, (n: number) => string][] = [
  [/^(insert|replace)/i, (n) => `${n} ${n === 1 ? "row" : "rows"} added`], [/^update/i, (n) => `${n} ${n === 1 ? "row" : "rows"} changed`], [/^delete/i, (n) => `${n} ${n === 1 ? "row" : "rows"} removed`],
  [/^create\s+table/i, () => "Table created"], [/^alter\s+table/i, () => "Table changed"], [/^drop\s+table/i, () => "Table removed"], [/^(select|with|show|desc|\()/i, () => "Empty set. No row matches."],
];
const near = (a: string, b: string) => a === b || (a !== "" && b !== "" && a !== "NULL" && b !== "NULL" && Number.isFinite(+a) && Number.isFinite(+b) && Math.abs(+a - +b) < 0.006);
/** Null means MySQL never answered, so nobody is marked wrong for a bad connection. */
export function readSql(task: Pick<SqlTask, "checks" | "want" | "ordered" | "named">, plan: SqlPlan, raw: { stdout: string; stderr: string } | null, mark: string, judge: boolean): SqlRun | null {
  const ran: { grids: Grid[]; rows: number }[] = [], passed = new Map<number, boolean>(), tidy = (s: string) => s.replace(/sandbox_db/g, plan.using ?? "school");
  let started = !plan.script, held: Grid[] = [], want: Grid[] | null = null, error = "";
  if (plan.script) {
    if (!raw) return null;
    for (const g of grids(raw.stdout)) {
      const [k, what, n, ok] = g.rows[0] ?? [];
      if (k !== mark) { (want ?? held).push({ head: g.head.map(tidy), rows: g.rows }); continue; }
      if (what === "start") started = true; else if (what === "ran") ran[+n!] = { grids: held, rows: +ok! }; else if (what === "check") passed.set(+n!, ok === "1"); else if (what === "want") want = [];
      held = [];
    }
    if (!started) return null;
    error = tidy(raw.stderr.split("\n").find((l) => l.startsWith("ERROR")) ?? "").replace(/ at line \d+: /, ": ").replace(/ at line \d+$/, "");
  }
  const steps: SqlRun["steps"] = [];
  for (const s of plan.steps) {
    const r = s.ran === undefined ? undefined : ran[s.ran], base = { line: s.line, text: s.text, grid: s.grid ?? null, done: s.done ?? "", error: s.error ?? "" };
    if (s.ran === undefined) steps.push(base);
    else if (r) { const grid = r.grids.at(-1) ?? null; steps.push({ ...base, grid, done: grid ? "" : (VERB.find(([re]) => re.test(s.text))?.[1](Math.max(0, r.rows)) ?? "Done") }); }
    else { steps.push({ ...base, error: error || "MySQL stopped here. Check this statement." }); break; }
    if (s.error) break;
  }
  if (!judge) return { steps, checks: null };
  const broken = steps.find((s) => s.error), checks: CheckItem[] = [{ label: "Every statement runs", ok: steps.length > 0 && !broken, note: broken ? `Line ${broken.line} has an error.` : "Write your first statement." }];
  task.checks.forEach((c, i) => checks.push({ label: c.label, note: broken ? "Fix the error first." : c.note, ok: !broken && (c.db ? plan.dbs.includes(c.db) : c.using ? plan.using === c.using : passed.get(i) === true) }));
  if (task.want) checks.push(...(broken ? [{ label: "Your SELECT gives the right answer", ok: false, note: "Fix the error first." }] : sameAnswer(task, steps.findLast((s) => /^(select|with|\(|show|desc)/i.test(s.text))?.grid ?? null, want?.[0] ?? null)));
  return { steps, checks };
}
function sameAnswer(task: Pick<SqlTask, "ordered" | "named">, got: Grid | null, want: Grid | null): CheckItem[] {
  if (!want) return [{ label: "Your SELECT gives the right answer", ok: false, note: "It couldn't be compared. Run it again." }];
  const heads = (g: Grid) => g.head.map((h) => h.toLowerCase()), cols = Boolean(got && got.head.length === want.head.length && (!task.named || heads(got).every((h, i) => h === heads(want)[i]))), count = got?.rows.length ?? 0;
  const left = [...want.rows], match = (a: string[], b: string[]) => a.length === b.length && a.every((c, i) => near(c, b[i]!));
  const loose = cols && count === left.length && got!.rows.every((r) => { const i = left.findIndex((w) => match(r, w)); if (i >= 0) left.splice(i, 1); return i >= 0; }), exact = loose && (!task.ordered || got!.rows.every((r, i) => match(r, want.rows[i]!)));
  return [
    { label: task.named ? `The columns are ${want.head.join(", ")}` : `It shows ${want.head.length === 1 ? "one column" : `${want.head.length} columns`}`, ok: cols, note: !got ? "Your last statement should be a SELECT that shows some rows." : got.head.length !== want.head.length ? `Yours shows ${got.head.length}.` : `Yours are ${got.head.join(", ")}. Use AS to name a column.` },
    { label: "The rows are right", ok: loose, note: count !== want.rows.length ? `There should be ${want.rows.length}. Yours has ${count}.` : "The number of rows is right, but some values are different." },
    ...(task.ordered ? [{ label: "They are in the right order", ok: exact, note: loose ? "Check ORDER BY, and which way it sorts." : "Get the rows right first." }] : []),
  ];
}
