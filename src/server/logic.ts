import "server-only";
import { cache } from "react";
import { testsKey, type LabTest } from "@/lib/checks";
import { dayKey } from "@/lib/format";
import book from "@/lib/logic/workbook.json";
import { isLogicLang, needed, passes, starter, type LevelView, type LogicLang, type LogicSummary, type StageBrief } from "@/lib/logic";
import { Batch, Solve, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, SolveDoc, UserDoc } from "@/lib/types";

/** The expected outputs are only read here, on the server. */
interface Found { id: string; title: string; ask: string; tests: LabTest[]; stage: number; level: number; at: number }
const ALL: Found[] = book.flatMap((s, stage) => s.levels.flatMap((l, level) => l.problems.map((p) => ({ ...p, stage, level }))).map((p, at) => ({ ...p, at })));
const BY = new Map(ALL.map((p) => [p.id, p])), LEVELS = book.flatMap((s, stage) => s.levels.map((l, level) => ({ stage, level, ids: l.problems.map((p) => p.id) })));
export const LOGIC_TOTAL = ALL.length;
/** For the homework picker: every level with its questions, and nothing that gives an answer away. */
export const logicLevels = () => book.flatMap((s) => s.levels.map((l) => ({ name: `${s.name}: ${l.name}`, items: l.problems.map(({ id, title, ask }) => ({ id, title, ask })) })));
/** Each stage with its questions, for counting. */
export const logicStages = () => book.map((s) => ({ name: s.name, goal: s.goal, items: s.levels.flatMap((l) => l.problems.map(({ id, title }) => ({ id, title }))) }));
export const logicWhere = (p: Found) => `${book[p.stage]!.name}: ${book[p.stage]!.levels[p.level]!.name}`;
export const problemOf = (id: string) => BY.get(id) ?? null;
export const solveId = (user: string, problem: string, lang: string) => `${user}:${problem}:${lang}`;

/** Everything one person has tried, without the code. MongoDB hands over 101 at first unless told otherwise, which would be a second trip. */
export const solvesOf = cache(async (user: string) => Solve.find({ _id: { $gte: `${user}:`, $lt: `${user};` } }).select("-code -user").sort({ at: -1 }).batchSize(2000).lean<SolveDoc[]>());
const solvedSet = (rows: SolveDoc[]) => new Set(rows.filter((r) => r.solvedAt).map((r) => r.problem));
/** Which levels are open, in order. Teachers see all of them. A level where something is already solved never closes again. */
function openLevels(done: Set<string>, staff: boolean) {
  let on = true;
  return LEVELS.map((l) => { const open = staff || on || l.ids.some((id) => done.has(id)); on = on && passes(l.ids.map((id) => done.has(id))); return open; });
}
const levelAt = (stage: number, level: number) => LEVELS.findIndex((l) => l.stage === stage && l.level === level);
export const isOpen = (p: Found, rows: SolveDoc[], staff: boolean) => openLevels(solvedSet(rows), staff)[levelAt(p.stage, p.level)]!;

/** The workbook page: every stage in short, and one of them in full. */
export async function workbook(user: ReadyUser, stage?: number) {
  const staff = user.role !== "student", rows = await solvesOf(user.id), done = solvedSet(rows), tried = new Set(rows.filter((r) => r.tries).map((r) => r.problem)), open = openLevels(done, staff);
  const stages: StageBrief[] = book.map((s, n) => { const ids = s.levels.flatMap((l) => l.problems.map((p) => p.id)); return { n, name: s.name, goal: s.goal, done: ids.filter((id) => done.has(id)).length, total: ids.length, open: open[levelAt(n, 0)]! }; });
  // The question left half done comes first, then the first unsolved one in the newest open level.
  const half = rows.find((r) => r.tries && !done.has(r.problem) && BY.has(r.problem)), last = LEVELS[open.lastIndexOf(true)]!, fresh = (staff ? LEVELS : [last, ...LEVELS.filter((_, i) => open[i])]).flatMap((l) => l.ids).find((id) => !done.has(id));
  const next = BY.get(half?.problem ?? fresh ?? "") ?? null, shown = stage !== undefined && book[stage] ? stage : (next?.stage ?? 0);
  const levels: LevelView[] = book[shown]!.levels.map((l, i) => ({ name: l.name, tip: l.tip, open: open[levelAt(shown, i)]!, done: l.problems.filter((p) => done.has(p.id)).length, problems: l.problems.map((p) => ({ id: p.id, title: p.title, solved: done.has(p.id), tried: tried.has(p.id) })) }));
  return { stages, shown, levels, solved: done.size, total: LOGIC_TOTAL, next: next && { id: next.id, title: next.title, stage: next.stage, where: `${book[next.stage]!.name}: ${book[next.stage]!.levels[next.level]!.name}`, half: Boolean(half) } };
}

/** One question with nothing that gives a hidden answer away. Null if there is none, "closed" if its level hasn't opened. */
export async function openProblem(user: ReadyUser, id: string, want?: string, homework = false) {
  const p = problemOf(id);
  if (!p) return null;
  const rows = await solvesOf(user.id);
  if (!homework && !isOpen(p, rows, user.role !== "student")) return "closed" as const;
  const own = rows.filter((r) => r.problem === id), lang: LogicLang = isLogicLang(want) ? want : isLogicLang(own[0]?.lang) ? own[0].lang : isLogicLang(rows[0]?.lang) ? rows[0].lang : "python";
  const saved = await Solve.findById(solveId(user.id, id, lang)).select("code").lean<SolveDoc>(), inputs = p.tests.map((t) => t.input), level = book[p.stage]!.levels[p.level]!;
  return {
    id, title: p.title, ask: p.ask, lang, stage: p.stage, where: `${book[p.stage]!.name}: ${level.name}`, tip: level.tip, code: saved?.code ?? "", starter: starter(lang, inputs),
    tests: p.tests.map((t) => (t.hidden ? { input: "", output: "", hidden: true } : t)), inputs, key: testsKey(p.tests), solved: own.filter((r) => r.solvedAt).map((r) => r.lang), next: nextAfter(p, rows, user.role !== "student"),
  };
}
export type LogicProblem = Exclude<Awaited<ReturnType<typeof openProblem>>, null | "closed">;
/** The next unsolved question in an open level, going round to the ones skipped before. */
export function nextAfter(p: Found, rows: SolveDoc[], staff: boolean) {
  const done = solvedSet(rows), open = openLevels(done, staff), at = ALL.findIndex((x) => x.id === p.id);
  const n = [...ALL.slice(at + 1), ...ALL.slice(0, at)].find((x) => !done.has(x.id) && open[levelAt(x.stage, x.level)]);
  return n ? { id: n.id, title: n.title } : null;
}
/** How many more questions open the next level, or 0 if this one already has. */
export function leftIn(p: Found, rows: SolveDoc[]) {
  const done = solvedSet(rows), ids = LEVELS[levelAt(p.stage, p.level)]!.ids;
  return passes(ids.map((id) => done.has(id))) ? 0 : needed(ids.length) - ids.filter((id) => done.has(id)).length;
}

export function summarise(rows: SolveDoc[]): LogicSummary {
  const solved = rows.filter((r) => r.solvedAt && BY.has(r.problem)), done = new Set(solved.map((r) => r.problem)), weekAgo = Date.now() - 7 * 86_400_000, langs: Record<string, number> = {};
  for (const r of solved) langs[r.lang] = (langs[r.lang] ?? 0) + 1;
  // A question solved in two languages counts once, on the day it was first solved.
  const first = new Map<string, Date>(); for (const r of solved) { const at = new Date(r.solvedAt!), old = first.get(r.problem); if (!old || at < old) first.set(r.problem, at); }
  return {
    solved: done.size, total: LOGIC_TOTAL, first: solved.filter((r) => r.tries === 1).length, tries: rows.reduce((n, r) => n + r.tries, 0), week: [...first.values()].filter((d) => +d >= weekAgo).length,
    stages: book.map((s) => { const ids = s.levels.flatMap((l) => l.problems.map((p) => p.id)); return { name: s.name, done: ids.filter((id) => done.has(id)).length, total: ids.length }; }),
    langs: Object.entries(langs).sort((a, b) => b[1] - a[1]), days: [...first.values()].map((d) => dayKey(d)),
  };
}
export const logicSummary = async (user: string) => summarise(await solvesOf(user));

/** For teachers: where each of their students is in the workbook. */
export async function logicStudents(user: ReadyUser) {
  const classes = await Batch.find({ ...(user.role === "teacher" ? { teacherId: user.id } : {}), archivedAt: null }).select("students").lean<BatchDoc[]>();
  const people = await User.find({ _id: { $in: [...new Set(classes.flatMap((c) => c.students.map(String)))].slice(0, 400) } }).select("name photo").lean<UserDoc[]>();
  const rows = await Solve.find({ user: { $in: people.map((p) => p._id) } }).select("-code").lean<SolveDoc[]>(), by = Map.groupBy(rows, (r) => String(r.user));
  return people.map((p) => {
    const own = by.get(String(p._id)) ?? [], s = summarise(own), at = own.map((r) => +new Date(r.at)).sort((a, b) => b - a)[0], on = s.stages.findLastIndex((x) => x.done > 0);
    return { id: String(p._id), name: p.name, photo: p.photo, solved: s.solved, week: s.week, tries: s.tries, stage: on < 0 ? "" : s.stages[on]!.name, lang: s.langs[0]?.[0] ?? "", last: at ? new Date(at).toISOString() : null };
  }).sort((a, b) => b.solved - a.solved || a.name.localeCompare(b.name));
}
