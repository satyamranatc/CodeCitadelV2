/** What every part of the Data labs shares: the two paths, their levels and the shape of a question. Questions themselves live in the files beside this one. */
export type TrackId = "sql" | "python";
export type DatasetId = "none" | "orders" | "sales" | "students" | "signups";
export interface DatasetSpec { id: DatasetId; filename: string; title: string; about: string; csv: string; columns: { name: string; type: string; note: string }[] }
export interface CheckItem { label: string; ok: boolean; note?: string }
/** `hints` go from a nudge to the line itself, and are opened one at a time. */
interface Question { id: string; level: number; title: string; ask: string; hints: string[]; starter: string }
/** `check` is Python that fills `checks` with `{label, ok, note}`. It sees `user_ns`, `df`, `raw` (the file untouched), `same`, `pd`, `np` and `plt`. */
export interface PythonTask extends Question { dataset: DatasetId; plot?: boolean; check: string }
/** `test` is a condition MySQL itself answers once the student's statements have run. `db` and `using` are about the database commands, which the lab looks after. */
export interface SqlCheck { label: string; note: string; test?: string; db?: string; using?: string; gone?: string }
/** `want` is a query whose answer the student's last SELECT should match. Row order only counts when the question asks for one. */
export interface SqlTask extends Question { kit: KitId; checks: SqlCheck[]; want?: string; ordered?: boolean; named?: boolean }
export type KitId = "server" | "empty" | "club" | "institute";
export interface KitTable { name: string; columns: { name: string; type: string; key: "" | "primary" | "foreign" }[]; rows: string[][] }

export interface Level { level: number; name: string; goal: string; points: number; /** Where to read about it first. */ read?: { label: string; href: string } }
export interface Track { id: TrackId; name: string; about: string; tools: string; levels: Level[] }

const note = (label: string, href: string) => ({ label, href });
export const TRACKS: Record<TrackId, Track> = {
  sql: {
    id: "sql", name: "SQL", tools: "MySQL 8", about: "Make a database from nothing, then add, read, change and delete rows one command at a time. After that come the questions an analyst is asked.",
    levels: [
      { level: 1, name: "Create a database and tables", goal: "Build the place your data lives in: the database, its tables, the right types and the rules.", points: 10, read: note("Building Tables", "/notes/sql/ddl-structure-commands") },
      { level: 2, name: "CRUD, one by one", goal: "Create, read, update and delete rows. One small command in each question.", points: 10, read: note("Adding, Changing and Deleting Data", "/notes/sql/dml-transaction-commands") },
      { level: 3, name: "Ask better questions", goal: "Filter, sort, limit and calculate with SELECT on the institute's tables.", points: 15, read: note("Asking Questions with SELECT", "/notes/sql/dql-data-retrieval") },
      { level: 4, name: "Count and group", goal: "Turn many rows into totals, averages and monthly numbers.", points: 15, read: note("Counting and Grouping", "/notes/sql/aggregations") },
      { level: 5, name: "Join tables", goal: "Connect tables with keys and bring their rows together.", points: 20, read: note("Joins", "/notes/sql/relational-joins") },
      { level: 6, name: "Work like an analyst", goal: "Subqueries, CTEs and window functions, on questions a manager would ask.", points: 25, read: note("Subqueries and Set Operations", "/notes/sql/subqueries-and-sets") },
    ],
  },
  python: {
    id: "python", name: "Python Libraries", tools: "NumPy, pandas and Matplotlib", about: "Work in a Jupyter notebook. Start with NumPy and pandas basics, clean messy files, find the answers in them and draw the charts.",
    levels: [
      { level: 1, name: "NumPy and pandas basics", goal: "Arrays, your first DataFrame, and picking the rows and columns you want.", points: 10 },
      { level: 2, name: "Cleaning: the simple part", goal: "Missing values, repeated rows, untidy names and wrong types.", points: 15 },
      { level: 3, name: "Cleaning: the hard part", goal: "Money written as text, spelling mistakes, mixed dates and impossible numbers.", points: 25 },
      { level: 4, name: "Group and compare", goal: "New columns, groupby and averages that answer a first question.", points: 20 },
      { level: 5, name: "Analytics", goal: "Merge, pivot, shares and growth: the questions a business asks.", points: 25 },
      { level: 6, name: "Matplotlib: first charts", goal: "Line, bar, histogram and scatter, with titles and labels.", points: 20 },
      { level: 7, name: "Matplotlib: tell the story", goal: "Pie and box plots, reference lines, heatmaps and small dashboards.", points: 30 },
    ],
  },
};
export const isTrack = (v: string): v is TrackId => v === "sql" || v === "python";
/** How many questions of a level open the next one: half of them, and at least two. */
export const toOpenNext = (count: number) => Math.min(count, Math.max(2, Math.ceil(count / 2)));

/** Reads a small CSV, with quoted cells. The first row is the heading. */
export function rowsOf(csv: string): string[][] {
  return csv.trimEnd().split("\n").map((line) => {
    const cells = [""]; let quoted = false;
    for (const c of line) if (c === '"') quoted = !quoted; else if (c === "," && !quoted) cells.push(""); else cells[cells.length - 1] += c;
    return cells;
  });
}
