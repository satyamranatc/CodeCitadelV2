import { describe, expect, it } from "vitest";
import { rowsOf, toOpenNext, TRACKS } from "@/lib/data-lab";
import { DATASETS } from "@/lib/data-lab/datasets";
import { KITS, linksOf, tablesOf } from "@/lib/data-lab/kits";
import { pythonScript, readPython } from "@/lib/data-lab/python-run";
import { PYTHON_TASKS } from "@/lib/data-lab/python-tasks";
import { planSql, readSql, splitSql } from "@/lib/data-lab/sql-run";
import { SQL_TASKS } from "@/lib/data-lab/sql-tasks";
import { PYTHON_ANSWERS, SQL_ANSWERS } from "./lab-answers";

const table = (head: string[], ...rows: string[][]) => { const bar = `+${head.map(() => "---").join("+")}+`; return [bar, `| ${head.join(" | ")} |`, bar, ...rows.map((r) => `| ${r.join(" | ")} |`), bar, ""].join("\n"); };
const said = (what: string, n: number, ok: number) => table(["k", "what", "n", "ok"], ["M", what, String(n), String(ok)]);

describe("the two paths", () => {
  it.each([["sql", SQL_TASKS, SQL_ANSWERS], ["python", PYTHON_TASKS, PYTHON_ANSWERS]] as const)("%s has levels in order, ids of its own and an answer for every question", (id, tasks, answers) => {
    expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length);
    expect(tasks.map((t) => t.level)).toEqual(tasks.map((t) => t.level).toSorted((a, b) => a - b));
    expect([...new Set(tasks.map((t) => t.level))]).toEqual(TRACKS[id].levels.map((l) => l.level));
    expect(Object.keys(answers).toSorted()).toEqual(tasks.map((t) => t.id).toSorted());
    for (const t of tasks) expect(t.hints.length, t.id).toBeGreaterThanOrEqual(2);
  });
  it("keeps the ids students already have progress under", () => {
    const ids = new Set(PYTHON_TASKS.map((t) => t.id));
    for (const id of ["pd-1-shape", "pd-2-missing", "pd-3-city-revenue", "pd-4-at-risk", "mpl-1-line", "mpl-3-pie", "mpl-4-pandas-combo"]) expect(ids.has(id), id).toBe(true);
  });
  it("needs half of a level, and at least two", () => { expect([1, 2, 3, 8, 11].map(toOpenNext)).toEqual([1, 2, 2, 4, 6]); });
  it("reads quoted cells, and gives every file a name for each column", () => {
    expect(rowsOf('a,b\n1,"₹8,000"\n2,')).toEqual([["a", "b"], ["1", "₹8,000"], ["2", ""]]);
    for (const d of Object.values(DATASETS)) if (d.csv) { const rows = rowsOf(d.csv); expect(rows[0]).toEqual(d.columns.map((c) => c.name)); for (const r of rows) expect(r).toHaveLength(d.columns.length); }
  });
  it("shows the same tables that the SQL makes", () => {
    const t = tablesOf("institute"), links = linksOf("institute"), columns = new Set(t.flatMap((x) => x.columns.map((c) => `${x.name}.${c.name}`)));
    expect(links.length).toBe(t.flatMap((x) => x.columns.filter((c) => c.key === "foreign")).length); expect(links.length).toBeGreaterThan(0);
    for (const l of links) { expect(columns).toContain(l.from); expect(columns).toContain(l.to); }
    expect(t.map((x) => [x.name, x.rows.length])).toEqual([["teachers", 3], ["students", 8], ["courses", 5], ["enrollments", 12], ["payments", 10]]);
    for (const x of [...t, ...tablesOf("club")]) for (const r of x.rows) expect(r, x.name).toHaveLength(x.columns.length);
    expect(t[1]!.columns.map((c) => c.key)).toEqual(["primary", "", "", "", "", "foreign"]);
  });
});

describe("SQL", () => {
  it("splits at semicolons, but not inside quotes or comments", () => {
    expect(splitSql("-- one; two\nSELECT 'a;b';\n\n/* x; */ SELECT `c;d` # end;\n")).toEqual([{ text: "SELECT 'a;b'", line: 2 }, { text: "SELECT `c;d`", line: 4 }]);
    expect(splitSql(" ;; -- nothing")).toEqual([]);
    expect(splitSql("SELECT 'it''s; ok'; SELECT 5--3")).toHaveLength(2);
  });
  const plan = (id: string, sql: string) => { const t = SQL_TASKS.find((x) => x.id === id)!; return { t, p: planSql(t, KITS[t.kit], sql, "M", true) }; };
  it("looks after databases by itself", () => {
    const { t, p } = plan("db-use", "CREATE DATABASE school; USE school; SELECT DATABASE();");
    expect(p.script).toBeNull();
    const r = readSql(t, p, null, "M", true)!;
    expect(r.checks!.every((c) => c.ok)).toBe(true);
    expect(r.steps.at(-1)!.grid!.rows).toEqual([["school"]]);
  });
  it("gives MySQL's own errors for databases, and stops there", () => {
    const step = (sql: string) => plan("db-use", sql).p.steps.at(-1)!.error;
    expect(step("USE school; SELECT 1")).toContain("1049"); expect(step("CREATE DATABASE a; CREATE DATABASE a")).toContain("1007"); expect(step("CREATE TABLE t (id INT)")).toContain("1046"); expect(step("DROP DATABASE a")).toContain("1008");
    expect(plan("db-use", "USE school; SELECT 1").p.steps).toHaveLength(1);
  });
  it("says what each statement did, and which one failed", () => {
    const { t, p } = plan("c-one", "INSERT INTO students (name) VALUES ('A');\nSELEC 1;");
    const r = readSql(t, p, { stdout: said("start", 0, 0) + said("ran", 0, 1), stderr: "ERROR 1064 (42000) at line 30: You have an error near 'SELEC 1' at line 1\n" }, "M", true)!;
    expect(r.steps[0]!.done).toBe("1 row added"); expect(r.steps[1]).toMatchObject({ line: 2, error: "ERROR 1064 (42000): You have an error near 'SELEC 1'" });
    expect(r.checks!.some((c) => c.ok)).toBe(false);
  });
  it("compares answers by value, and asks for an order only when the question does", () => {
    const judge = (id: string, mine: string, want: string) => { const { t, p } = plan(id, "SELECT 1"); return readSql(t, p, { stdout: said("start", 0, 0) + mine + said("ran", 0, -1) + said("want", 0, 0) + want, stderr: "" }, "M", true)!.checks!.map((c) => c.ok); };
    const a = table(["name", "fee"], ["Java", "9000"], ["SQL", "5000"]), flipped = table(["name", "fee"], ["SQL", "5000.00"], ["Java", "9000"]);
    expect(judge("r-columns", flipped, a)).toEqual([true, true, true]); expect(judge("q-sort", flipped, a)).toEqual([true, true, true, false]); expect(judge("q-sort", a, a)).toEqual([true, true, true, true]);
    expect(judge("q-calc", table(["name", "x"], ["Java", "9000"]), table(["name", "with_gst"], ["Java", "9000"]))).toEqual([true, false, false]);
  });
  it("can't be fooled by a script that prints its own verdict, and never blames a lost connection", () => {
    const { t, p } = plan("c-one", "SELECT 'other', 'check', 0, 1");
    expect(readSql(t, p, { stdout: said("start", 0, 0) + table(["k", "what", "n", "ok"], ["other", "check", "0", "1"]) + said("ran", 0, -1), stderr: "" }, "M", true)!.checks![1]!.ok).toBe(false);
    expect(readSql(t, p, null, "M", true)).toBeNull(); expect(readSql(t, p, { stdout: "", stderr: "timeout" }, "M", true)).toBeNull();
  });
});

describe("the notebook", () => {
  const line = (mark: string, kind: string, v: unknown) => `${mark} ${kind} ${Buffer.from(JSON.stringify(v)).toString("base64")}\n`;
  it("reads only what its own run reported", () => {
    const r = readPython(line("X", "checks", [{ label: "fake", ok: true }]) + line("M", "text", "₹8,000\n") + line("M", "checks", [{ label: "real", ok: false }]), "", "M")!;
    expect(r.text).toBe("₹8,000"); expect(r.checks).toEqual([{ label: "real", ok: false }]);
    expect(readPython("", "", "M")).toBeNull();
  });
  it("puts code into the script as text, so quotes and slashes can't break out", () => {
    const s = pythonScript(PYTHON_TASKS[0]!, ["a = '\\n'"], `print("""x""")\n'''`, "M", true);
    expect(s).toContain(JSON.stringify(`print("""x""")\n'''`)); expect(s).toContain(`for _src in ["a = '\\\\n'"]`);
  });
});
