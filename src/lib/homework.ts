/** Homework made of Practice questions. The rules here are shared by the pages and the server. */
export interface Solved { at: Date | null; tries: number }
/** `late` was solved after the due date and still counts. `closed` was too, but this homework doesn't take late work. */
export type CellState = "done" | "late" | "closed" | "tried" | "none";
interface Rule { dueAt: Date | string | null; allowLate: boolean; points: number | null }
export const MOST = 50;

export function stateOf(s: Solved | undefined, work: Rule): CellState {
  if (!s?.at) return s?.tries ? "tried" : "none";
  if (!work.dueAt || +s.at <= +new Date(work.dueAt)) return "done";
  return work.allowLate ? "late" : "closed";
}
/** How many count, and the marks that much is worth, to one decimal place. */
export function share(cells: { state: CellState }[], work: Rule) {
  const total = cells.length, onTime = cells.filter((c) => c.state === "done").length, late = cells.filter((c) => c.state === "late").length, done = onTime + late;
  return { done, total, onTime, all: total > 0 && done === total, late: late > 0, marks: work.points === null || !total ? null : Math.round((work.points * done * 10) / total) / 10 };
}
export const STATE_NAME: Record<CellState, string> = { done: "Solved on time", late: "Solved late", closed: "Solved after the due date, doesn’t count", tried: "Tried, not solved", none: "Not started" };
