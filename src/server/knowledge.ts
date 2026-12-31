import "server-only";
import { TASKS as DESIGNS } from "@/lib/design/tasks";
import { CONCEPTS, type Evidence } from "@/lib/knowledge";
import type { ReadyUser } from "@/lib/session";
import { dataPaths, webPath } from "./data-lab";
import { designsOf } from "./design";
import { logicSummary } from "./logic";

/** What someone's own practice says they know. Nothing is stored: it is counted from what they solved. */
export async function evidenceOf(user: ReadyUser): Promise<Evidence> {
  const [logic, paths, javascript, react, designs] = await Promise.all([logicSummary(user.id), dataPaths(user), webPath("javascript", user), webPath("react", user), designsOf(user.id)]), data = { ...paths, javascript, react }, drawn = new Set(designs.filter((d) => d.solvedAt).map((d) => d.task)), all: Evidence = {};
  for (const { id, proof: p } of CONCEPTS) {
    if (!p) continue;
    const parts = p.from === "logic" ? p.stages.map((n) => logic.stages[n]!) : p.from === "design" ? DESIGNS.filter((t) => p.groups.includes(t.group)).map((t) => ({ done: Number(drawn.has(t.id)), total: 1 })) : data[p.from].levels.filter((l) => p.levels.includes(l.level)).map((l) => ({ done: l.done, total: l.tasks.length }));
    all[id] = { done: parts.reduce((n, x) => n + x.done, 0), total: parts.reduce((n, x) => n + x.total, 0) };
  }
  return all;
}
