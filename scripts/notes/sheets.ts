/** What the Excel notes need while they are built: the practice file, a check of every formula, and the numbers of the moving sheets, so that nobody types an answer by hand. */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import type { FileCard, FilmData, LiveSheet, Question } from "../../src/lib/notes-types";
import { type Book, cellAt, Err, moved, open, placeOf, type Raw, show, typed, type Val } from "../../src/lib/sheet";
import { cellsIn, type Show, type Step } from "../../src/lib/sheet-show";

type Looks = Record<string, Record<string, "rupee" | "percent" | "date">>;
let kept: (Book & { looks: Looks }) | null = null;
/** The practice file as it is after the chapters have added their columns. Today is always 20 January 2026 in there. */
export const practice = () => (kept ??= { ...(JSON.parse(execFileSync("python3", ["scripts/notes/excel/workbook.py", "json"], { encoding: "utf8", maxBuffer: 1e8 })) as Book & { looks: Looks }), today: 46042 });

const plain = (s: string) => s.replace(/[₹,]/g, ""), number = (s: string) => (/^-?[\d.]+%$/.test(plain(s)) ? Number(plain(s).slice(0, -1)) / 100 : plain(s).trim() === "" ? NaN : Number(plain(s)));
const says = (v: Val | Val[][]) => (Array.isArray(v) ? v.map((r) => r.map(show).join("   ")).join("\n") : show(v));
const equal = (v: Val | Val[][], want: string) => says(v).toLowerCase() === want.toLowerCase() || (typeof v === "number" && Math.abs(v - number(want)) < 0.0051);
/** Is the answer under a ```excel example what the formula gives? */
export function wrongAnswer(formula: string, sheet: string, want: string): string | null {
  const v = open(practice()).ask(formula.replace(/\n/g, " "), sheet), rows = /^(\d+) rows/.exec(want);
  return equal(v, want) || (rows && Array.isArray(v) && v.length === Number(rows[1])) ? null : `${formula} gives ${says(v).slice(0, 80)}, not ${want}`;
}

/** Questions: `? question`, then `- wrong` and `+ right`, or `# answer|the same answer`. `= why` ends one, and `! Sheet =formula` proves the right answer. */
export function questions(text: string): Question[] {
  const out: Question[] = []; let q: Partial<Question> & { proof?: [string, string] } = {};
  for (const l of text.split("\n")) {
    const kind = l.slice(0, 2), rest = l.slice(2).trim(); if (!l.trim()) continue;
    if (kind === "? ") q = { q: rest }; else if (kind === "- " || kind === "+ ") { q.options = [...(q.options ?? []), rest]; if (kind === "+ ") { if (q.right !== undefined) throw new Error(`two right answers: ${q.q}`); q.right = q.options.length - 1; } }
    else if (kind === "# ") q.type = rest.split("|"); else if (kind === "! ") { const at = rest.indexOf(" "); q.proof = [rest.slice(0, at), rest.slice(at + 1)]; }
    else if (kind === "= ") {
      if (!q.q || (!q.type && (q.right === undefined || q.options!.length < 2))) throw new Error(`a question without an answer: ${q.q}`); if (q.options && new Set(q.options).size !== q.options.length) throw new Error(`the same answer twice: ${q.q}`);
      if (q.proof) { const v = open(practice()).ask(q.proof[1], q.proof[0]), want = (q.type?.[0] ?? q.options![q.right!]!).replace(/`/g, ""); if (!equal(v, want)) throw new Error(`${q.q}: ${q.proof[1]} gives ${says(v)}, not ${want}`); }
      out.push({ q: q.q, ...(q.options && { options: q.options, right: q.right }), ...(q.type && { type: q.type }), why: rest });
    } else throw new Error(`can't read "${l}"`);
  }
  if (out.length < 3) throw new Error("too few questions"); return out;
}

/** `@sheet Bill A1:D6`: what the reader gets to see and to do. The formula we would write has to work, or the build stops. */
export function liveSheet(head: string, json: string): { q: string; sheet: LiveSheet } {
  const [name = "", view = "A1:D6"] = head.trim().split(" "), d = JSON.parse(json) as { q: string; do?: Record<string, string>; hints?: Record<string, string>; clear?: string; set?: Record<string, Raw>; looks?: LiveSheet["looks"]; rows?: Raw[][] }, book = practice(), all = book.sheets[name] ?? {};
  const cells: Record<string, string | number | boolean> = {}; for (const [k, v] of Object.entries(all)) if (v !== null && !d.rows) cells[k] = v; d.rows?.forEach((r, i) => r.forEach((v, j) => { if (v !== null && v !== "") cells[cellAt(i + 1, j + 1)] = v; }));
  for (const range of d.clear?.split(",") ?? []) for (const k of cellsIn(range)) delete cells[k]; for (const [k, v] of Object.entries(d.set ?? {})) if (v !== null) cells[k] = v;
  const [a = "", b = a] = view.split(":"), [r1, c1] = placeOf(a), [r2, c2] = placeOf(b); for (const k of Object.keys(cells)) { const [r, c] = placeOf(k); if (r < r1 || r > r2 || c < c1 || c > c2) delete cells[k]; }
  const tasks = Object.entries(d.do ?? {}).map(([at, f]) => ({ at, f, ...(d.hints?.[at] && { hint: d.hints[at] }) })); for (const t of tasks) delete cells[t.at];
  const tables = Object.fromEntries(Object.entries(book.tables ?? {}).filter(([, t]) => t.sheet === name && !d.rows)), looks = Object.fromEntries(Object.entries({ ...(!d.rows && book.looks[name]), ...d.looks }).filter(([k]) => k in cells || tasks.some((t) => t.at === k)));
  const x = open({ sheets: { [name]: { ...cells, ...Object.fromEntries(tasks.map((t) => [t.at, t.f])) } }, tables, today: 46042 });
  for (const t of tasks) { const v = x.cell(name, t.at); if (v instanceof Err || v === null || v === "") throw new Error(`${t.at}: ${t.f} gives ${says(v) || "nothing"}`); const alone = open({ sheets: { [name]: cells }, tables }).cell(name, t.at); if (alone !== null) throw new Error(`${t.at} is already full`); }
  return { q: d.q, sheet: { name, view, cells, ...(Object.keys(looks).length && { looks }), ...(Object.keys(tables).length && { tables }), tasks } };
}

/** Works out the numbers of a moving sheet. A formula that is typed gives its answer by itself, pulling it fills the others, and a changed number changes all that follow from it. */
export function animate(d: Show & { table?: string }): Show {
  const { table, ...s } = d; let cells: Record<string, Raw> = {}, seen: Record<string, string> = {}; s.rows.forEach((r, i) => r.forEach((v, j) => { cells[cellAt(i + 1, j + 1)] = typed(v); seen[cellAt(i + 1, j + 1)] = v; }));
  const cols = s.rows[0]!.length, book = (): Book => ({ sheets: { S: cells }, ...(table && { tables: { [table]: { sheet: "S", top: 1, left: 1, heads: s.rows[0]!.filter(Boolean), rows: s.rows.filter((r) => r[0]).length - 1 } } }), today: 46042 }); void cols;
  const write = (v: Val, like = "") => { if (typeof v !== "number") return show(v); const t = String(Math.round(v * 100) / 100); return like.startsWith("₹") ? `₹${Number(t).toLocaleString("en-IN")}` : like.includes(",") || Math.abs(v) >= 1000 && Object.values(seen).some((x) => /^\d{1,3}(,\d{2,3})+$/.test(x)) ? Number(t).toLocaleString("en-IN") : t; };
  const steps = s.steps.map((p, i): Step => {
    const at = p.at, set: Record<string, string> = { ...p.set }, given = new Set(Object.keys(set)), old = { ...seen };
    for (const [k, v] of Object.entries(set)) { cells[k] = typed(v); }
    if (p.type !== undefined && at) { if (p.type.startsWith("=")) cells[at] = p.type; else { cells[at] = typed(p.type); set[at] ??= p.type; } }
    if (p.pull) { const from = cells[p.pull[0]] ?? null; if (typeof from === "string" && from.startsWith("=")) { const [r0, c0] = placeOf(p.pull[0]); for (const k of cellsIn(`${p.pull[0]}:${p.pull[1]}`)) { const [r, c] = placeOf(k); cells[k] = moved(from, r - r0, c - c0); given.delete(k); } } }
    if (p.order || p.insert || p.cut) { cells = Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, typeof v === "string" && v.startsWith("=") ? typed(seen[k] ?? "") : v])); }
    const x = open(book());
    for (const [k, f] of [...Object.entries(cells), ...[...x.poured("S")].map(([k]) => [k, "="] as const)]) { if (typeof f !== "string" || !f.startsWith("=")) continue; const v = x.cell("S", k), t = write(v, set[k] ?? old[k]); if (given.has(k) && p.set?.[k] !== undefined && typed(p.set[k]!) !== f && !equal(v, p.set[k]!)) throw new Error(`step ${i + 1}: ${k} is ${t}, not ${p.set[k]}`); if (p.set?.[k] !== undefined) continue; if (t !== (old[k] ?? "")) set[k] = t; }
    for (const [k, v] of Object.entries(set)) { if (v.startsWith("=")) { const got = x.cell("S", k); set[k] = write(got, old[k]); } seen[k] = set[k]!; }
    if (p.order && !p.cols) { const first = s.rows.length - p.order.length, row = (r: number) => s.rows[0]!.map((_, c) => old[cellAt(r, c + 1)] ?? ""); p.order.forEach((from, n) => row(from).forEach((v, c) => { seen[cellAt(first + n + 1, c + 1)] = v; cells[cellAt(first + n + 1, c + 1)] = typed(v); })); }
    if (p.insert || p.cut) { cells = {}; seen = {}; }
    for (const l of [p.at, ...(p.look ?? []), ...Object.keys(p.tag ?? {}), p.run?.over, ...Object.keys(p.run?.hit ?? {})]) if (l && !/^[A-Z]\d+(:[A-Z]\d+)?$/.test(l)) throw new Error(`step ${i + 1}: ${l} is no address`);
    return { ...p, ...(Object.keys(set).length && { set }) };
  });
  return { ...s, steps };
}

const folder = "public/notes/excel";
/** `@file tasks` is the practice file of the chapter itself. Any other is `@file shop-year.xlsx | its name | what it is | what is in it, and that`. */
export function fileCard(line: string, chapter: string): FileCard {
  const [path = "", name = "", about = "", holds = ""] = line.split("|").map((x) => x.trim());
  if (path === "tasks") { const f = readdirSync(`${folder}/tasks`).find((x) => x === chapter.replace(/\.md$/, ".xlsx")); if (!f) throw new Error(`${chapter} has no practice file yet: python3 scripts/notes/excel/samples.py`); const all = (JSON.parse(readFileSync("scripts/notes/excel/tasks.json", "utf8")) as Record<string, { tasks: unknown[]; sheets: string[] }>)[f.slice(0, 2)]!; return { href: `/notes/excel/tasks/${f}`, name: "The practice file of this chapter", bytes: statSync(`${folder}/tasks/${f}`).size, about: `${all.tasks.length} tasks. Type into the yellow cells, and the file itself tells you whether it is right. The answers are on its last sheet.`, holds: ["Tasks", ...all.sheets, "Answers"] }; }
  if (!existsSync(`${folder}/${path}`)) throw new Error(`there is no file ${path}`); if (!name || !about) throw new Error(`${path} needs a name and a sentence`);
  return { href: `/notes/excel/${path}`, name, bytes: statSync(`${folder}/${path}`).size, about, holds: holds ? holds.split(",").map((x) => x.trim()) : [] };
}
/** The film maker writes down how long each film became. */
export function film(name: string): FilmData {
  const made = (JSON.parse(readFileSync("scripts/notes/excel/films-made.json", "utf8")) as Record<string, { w: number; h: number; seconds: number; steps: string[] }>)[name]; if (!made || !existsSync(`${folder}/films/${name}.mp4`)) throw new Error(`there is no film called ${name}: npx tsx scripts/notes/film/make.ts ${name}`);
  return { src: `/notes/excel/films/${name}.mp4`, poster: `/notes/excel/films/${name}.webp`, ...made };
}
