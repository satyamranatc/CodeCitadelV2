import type { Grid } from "./notes-types";

/** Printed between making the practice tables and the query, so only the query's own results are shown. */
export const MARK = "START HERE";
export const withTables = (tables: string, sql: string) => `${tables}\nSELECT '${MARK}' AS mark;\n${sql}`;

/** MySQL draws its results as text tables. This reads them back. */
export function grids(text: string): Grid[] {
  const out: Grid[] = []; let now: Grid | null = null, rules = 0;
  for (const line of text.split("\n")) {
    if (/^\+[-+]+\+$/.test(line)) { rules = rules === 3 ? 1 : rules + 1; if (rules === 3) { if (now) out.push(now); now = null; } continue; }
    if (!line.startsWith("|")) continue;
    const cells = line.slice(1, line.lastIndexOf("|")).split(" | ").map((c) => c.trim());
    if (now) now.rows.push(cells); else now = { head: cells, rows: [] };
  }
  return out;
}
/** What a reader should see: the query's own tables and the first error, without the names a compiler's account gives things. */
export function readRun(r: { stdout: string; stderr: string }): { out: Grid[]; error: string } {
  const all = grids(r.stdout), start = all.findIndex((g) => g.rows[0]?.[0] === MARK), tidy = (s: string) => s.replace(/sandbox_db/g, "institute");
  const out = all.slice(start + 1).filter((g) => g.head[1] !== "Op").map((g) => ({ head: g.head.map(tidy), rows: g.rows }));
  return { out, error: tidy(r.stderr).trim().split("\n")[0]!.replace(/^ERROR (\d+) \((\w+)\) at line \d+: /, "ERROR $1 ($2): ") };
}
