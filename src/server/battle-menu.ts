import "server-only";
import type { BattleKind, BattleMenu, BattleTopic } from "@/lib/battle";
import { GROUPS, TASKS, type Group } from "@/lib/design/tasks";
import { TRACKS, type TrackId } from "@/lib/data-lab";
import { dataLabRows, pathOf } from "./data-lab";
import { logicStages } from "./logic";

const LOGIC: BattleTopic[] = logicStages().map((s, n) => ({ id: `s${n}`, name: s.name, items: s.items }));
// The battle room shows one width and lets people write CSS, so designs that need a phone view or have their CSS written already stay in Practice.
const DESIGN: BattleTopic[] = (Object.keys(GROUPS) as Group[]).filter((g) => g !== "html").map((g) => ({ id: g, name: GROUPS[g][0], items: TASKS.filter((t) => t.group === g && !t.phone).map(({ id, title }) => ({ id, title })) })).filter((g) => g.items.length);
/** What somebody can choose for a battle. In Data, only the levels they have opened themselves, so a battle is no way around a locked one. */
export async function battleMenu(user: string): Promise<BattleMenu> {
  const rows = await dataLabRows(user);
  return { logic: LOGIC, design: DESIGN, data: (Object.keys(TRACKS) as TrackId[]).flatMap((track) => pathOf(track, rows, false).levels.filter((l) => l.open && l.tasks.length).map((l) => ({ id: `${track}-${l.level}`, name: `${track === "sql" ? "SQL" : "Python"}: ${l.name}`, items: l.tasks.map(({ id, title }) => ({ id, title })) }))) };
}
/** The topic, or the one question in it. Null when it isn't on this person's menu. */
export async function chosen(user: string, kind: BattleKind, topic: string, item: string) {
  const t = (await battleMenu(user))[kind].find((x) => x.id === topic), one = item ? t?.items.find((x) => x.id === item) : undefined;
  if (!t || (item && !one)) return null;
  return { about: one ? one.title : t.name, one: Boolean(one), pool: one ? [one.id] : t.items.map((x) => x.id) };
}
/** From the chosen questions: new to both if there are enough, in the order Practice has them. */
export function pickFrom(pool: string[], done: [Set<string>, Set<string>], count: number, rand = Math.random) {
  const took = new Set(pool.map((id) => ({ id, seen: Number(done[0].has(id)) + Number(done[1].has(id)), r: rand() })).sort((x, y) => x.seen - y.seen || x.r - y.r).slice(0, count).map((x) => x.id));
  return pool.filter((id) => took.has(id));
}
