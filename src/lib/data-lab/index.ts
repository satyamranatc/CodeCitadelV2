import type { ArtName } from "@/lib/roadmaps";

/** What every part of the Data labs shares: the two paths, their levels and the shape of a question. Questions themselves live in the files beside this one. */
export type DataTrack = "sql" | "python";
/** JavaScript and React use the same levels, points and room, but they belong to web development, so each has a page of its own beside Web design. */
export type WebTrack = "javascript" | "react";
export type TrackId = DataTrack | WebTrack;
export const DATA_TRACKS: DataTrack[] = ["sql", "python"];
export type DatasetId = "none" | "orders" | "sales" | "students" | "signups";
export interface DatasetSpec { id: DatasetId; filename: string; title: string; about: string; csv: string; columns: { name: string; type: string; note: string }[] }
export interface CheckItem { label: string; ok: boolean; note?: string }
/** `hints` go from a nudge to the line itself, and are opened one at a time. */
interface Question { id: string; level: number; title: string; ask: string; hints: string[]; starter: string }
/** `check` is Python that fills `checks` with `{label, ok, note}`. It sees `user_ns`, `df`, `raw` (the file untouched), `same`, `shown(x)` for what was printed, `pd`, `np` and `plt`. */
export interface PythonTask extends Question { dataset: DatasetId; plot?: boolean; /** The student opens the file, so `df` is not there yet. */ fresh?: boolean; check: string }
/** `test` is a condition MySQL itself answers once the student's statements have run. `db` and `using` are about the database commands, which the lab looks after. */
export interface SqlCheck { label: string; note: string; test?: string; db?: string; using?: string; gone?: string }
/** `want` is a query whose answer the student's last SELECT should match. Row order only counts when the question asks for one. */
export interface SqlTask extends Question { kit: KitId; checks: SqlCheck[]; want?: string; ordered?: boolean; named?: boolean }
/**
 * One thing an answer has to do. `test` is JavaScript that runs after the student's own code, on the same page, with the helpers of `js-room.ts` as `t`.
 * With `want`, what it gives has to equal that; without it, it has to be true. `uses` is a pattern for the code itself, without its strings and comments.
 */
export interface JsCheck { label: string; note: string; test?: string; want?: unknown; uses?: string; /** New values for names at the top of the code, so an answer that only fits the example is found out. */ given?: Record<string, string>; /** What the browser remembers from the last visit. */ store?: Record<string, string> }
/** What a made-up address answers. Nothing here ever leaves the browser. */
export interface JsReply { status?: number; body?: unknown; /** No connection at all. */ fails?: true; /** How long it takes. Without it, about a third of a second. */ ms?: number }
/** A question with `html` works on a page. The others only print. */
export interface JsTask extends Question { checks: JsCheck[]; html?: string; css?: string; api?: Record<string, JsReply> }
/** A question that is answered with a React component. Its styles are ready. `goal` is what happens before the picture of the finished app is taken, in the words of a check. */
export interface ReactTask extends Question { checks: JsCheck[]; css: string; goal: string; api?: Record<string, JsReply> }
export type KitId = "server" | "empty" | "club" | "institute";
export interface KitTable { name: string; columns: { name: string; type: string; key: "" | "primary" | "foreign" }[]; rows: string[][] }

export interface Level { level: number; /** The drawing that stands beside it. */ art: ArtName; name: string; goal: string; points: number; /** Where to read about it first. */ read?: { label: string; href: string } }
export interface Track { id: TrackId; name: string; about: string; tools: string; levels: Level[] }

const note = (label: string, href: string) => ({ label, href });
export const TRACKS: Record<TrackId, Track> = {
  sql: {
    id: "sql", name: "SQL", tools: "MySQL 8", about: "Make a database from nothing, then add, read, change and delete rows one command at a time. After that come the questions an analyst is asked.",
    levels: [
      { level: 1, art: "table", name: "Create a database and tables", goal: "Build the place your data lives in: the database, its tables, the right types and the rules.", points: 10, read: note("Making Your Own Tables", "/notes/sql/ddl-structure-commands") },
      { level: 2, art: "blocks", name: "CRUD, one by one", goal: "Create, read, update and delete rows. One small command in each question.", points: 10, read: note("Changing Data Safely", "/notes/sql/dml-transaction-commands") },
      { level: 3, art: "bubble", name: "Ask better questions", goal: "Filter, sort, limit and calculate with SELECT on the institute's tables.", points: 15, read: note("Finding the Rows You Want", "/notes/sql/dql-data-retrieval") },
      { level: 4, art: "chart", name: "Count and group", goal: "Turn many rows into totals, averages and monthly numbers.", points: 15, read: note("Counting and Adding Up", "/notes/sql/aggregations") },
      { level: 5, art: "network", name: "Join tables", goal: "Connect tables with keys and bring their rows together.", points: 20, read: note("Joining Two Tables", "/notes/sql/relational-joins") },
      { level: 6, art: "trophy", name: "Work like an analyst", goal: "Subqueries, CTEs and window functions, on questions a manager would ask.", points: 25, read: note("Questions Inside Questions", "/notes/sql/subqueries-and-sets") },
    ],
  },
  python: {
    id: "python", name: "Python Libraries", tools: "pandas, NumPy and Matplotlib", about: "Work in a Jupyter notebook. Open your first file with pandas, meet NumPy, clean messy files, find the answers in them and draw the charts.",
    levels: [
      { level: 1, art: "panda", name: "Meet pandas", goal: "Open a file, print it, look at the top and the bottom, and ask it simple questions. No experience needed.", points: 10 },
      { level: 2, art: "target", name: "Pick, filter and sort", goal: "Take only the rows and columns you want, put them in order, and add a column of your own.", points: 10 },
      { level: 3, art: "bolt", name: "NumPy, the engine inside", goal: "The fast arrays under every pandas column. Easy now, because you already know what they hold.", points: 10 },
      { level: 4, art: "plant", name: "Cleaning: the simple part", goal: "Missing values, repeated rows, untidy names and wrong types.", points: 15 },
      { level: 5, art: "gear", name: "Cleaning: the hard part", goal: "Money written as text, spelling mistakes, mixed dates and impossible numbers.", points: 25 },
      { level: 6, art: "blocks", name: "Group and compare", goal: "New columns, groupby and averages that answer a first question.", points: 20 },
      { level: 7, art: "tree", name: "Analytics", goal: "Merge, pivot, shares and growth: the questions a business asks.", points: 25 },
      { level: 8, art: "chart", name: "Matplotlib: first charts", goal: "Line, bar, histogram and scatter, with titles and labels.", points: 20 },
      { level: 9, art: "palette", name: "Matplotlib: tell the story", goal: "Pie and box plots, reference lines, heatmaps and small dashboards.", points: 30 },
    ],
  },
  javascript: {
    id: "javascript", name: "JavaScript", tools: "Your own browser", about: "From your first printed word to small apps you could really use. Your code runs here, in your browser, and you see the page change.",
    levels: [
      { level: 1, art: "keyboard", name: "First steps", goal: "Print something, keep values in names, and calculate with them.", points: 10 },
      { level: 2, art: "target", name: "Decisions", goal: "Let the code choose what to do with if, else and a few short forms.", points: 10 },
      { level: 3, art: "gear", name: "Loops", goal: "Say it once and let the computer repeat it.", points: 10 },
      { level: 4, art: "blocks", name: "Functions", goal: "Give a piece of work a name, and use it as often as you like.", points: 15 },
      { level: 5, art: "books", name: "Lists", goal: "Many values under one name: add, remove, count and search.", points: 15 },
      { level: 6, art: "chip", name: "Objects", goal: "Describe one thing with all its details, such as a student or a phone.", points: 15 },
      { level: 7, art: "chart", name: "Whole lists at once", goal: "map, filter, reduce and sort. You will use them every single day.", points: 20 },
      { level: 8, art: "browser", name: "Change the page", goal: "Find something on a page, change it, and build new parts with code.", points: 15 },
      { level: 9, art: "bubble", name: "Listen to people", goal: "Clicks, typing, forms and keys. The page answers.", points: 20 },
      { level: 10, art: "rocket", name: "Modern JavaScript", goal: "Shorter ways to write, functions that remember, and classes. React is built on this.", points: 25 },
      { level: 11, art: "network", name: "Waiting for things", goal: "Timers, promises, and data that comes from a server.", points: 25 },
      { level: 12, art: "trophy", name: "Small apps", goal: "Everything together, in things you could show to a friend.", points: 30 },
    ],
  },
  react: {
    id: "react", name: "React", tools: "React 19, in your own browser", about: "Build real screens out of small parts. The styles are ready, so every answer looks finished, and the preview changes while you type.",
    levels: [
      { level: 1, art: "blocks", name: "First components", goal: "Write your first pieces of a screen in JSX, and put them together.", points: 10, read: note("JSX", "/notes/react/jsx") },
      { level: 2, art: "chip", name: "Props", goal: "One component, used many times, each time with other values.", points: 10, read: note("Props", "/notes/react/props") },
      { level: 3, art: "books", name: "Lists and conditions", goal: "Draw a whole list from data, and show things only when they are true.", points: 15, read: note("Lists and Keys", "/notes/react/lists-and-keys") },
      { level: 4, art: "bolt", name: "State", goal: "Let a component remember something, and watch the screen follow.", points: 15, read: note("State: The Memory", "/notes/react/state") },
      { level: 5, art: "keyboard", name: "Forms", goal: "Fields, choices and rules, all kept in state.", points: 15, read: note("Forms", "/notes/react/forms") },
      { level: 6, art: "table", name: "Lists that change", goal: "Add, remove, change, search and sort, without touching the old list.", points: 20, read: note("State: The Memory", "/notes/react/state") },
      { level: 7, art: "network", name: "Share state", goal: "Two components need the same value. Find the right place for it.", points: 20, read: note("Sharing State", "/notes/react/lifting-state-up") },
      { level: 8, art: "server", name: "Effects", goal: "Timers, storage, keys and servers: everything outside of React.", points: 25, read: note("Effects", "/notes/react/effects") },
      { level: 9, art: "gear", name: "More hooks", goal: "Refs, reducers, context, and hooks you write yourself.", points: 25, read: note("Your Own Hooks", "/notes/react/custom-hooks") },
      { level: 10, art: "trophy", name: "Small apps", goal: "Everything together, in six apps you could show to a friend.", points: 30 },
    ],
  },
};
/** Where a track lives. */
export const trackHref = (t: TrackId) => (isTrack(t) ? `/data-lab/${t}` : `/${t}`);
/** Where to try things without marks. Plain JavaScript already has a whole lab for that. */
export const playHref = (t: TrackId) => (t === "javascript" ? "/labs/new?lang=html" : `${trackHref(t)}/play`);
/** The character of each path, and the line it opens with. */
export const HOSTS: Record<TrackId, { art: ArtName; hello: string }> = {
  sql: { art: "database", hello: "Ask me anything. I answer in rows." },
  python: { art: "panda", hello: "Bring me a messy file. We’ll understand it together." },
  javascript: { art: "bolt", hello: "Press the switch. I make things happen." },
  react: { art: "atom", hello: "Everything is made of small parts. So are screens." },
};
export const isTrack = (v: string): v is DataTrack => v === "sql" || v === "python";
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
