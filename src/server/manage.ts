import "server-only";
import { Batch, DataLab, Design, Solve, Speaking, User } from "@/lib/models";
import { TRACKS, toOpenNext, type TrackId } from "@/lib/data-lab";
import { GROUPS, TASKS as DESIGNS, type Group } from "@/lib/design/tasks";
import { needed } from "@/lib/logic";
import { PATHS } from "@/lib/path";
import { levelKey, passed } from "@/lib/path/rules";
import type { PathId } from "@/lib/path/types";
import type { ReadyUser } from "@/lib/session";
import { COURSES, keyOf, type Course } from "@/lib/speaking";
import type { BatchDoc, DataLabDoc, DesignDoc, SolveDoc, SpeakingDoc, UserDoc } from "@/lib/types";
import { dataLevels } from "./data-lab";
import { logicStages } from "./logic";
import { Journey, journeyId } from "./path";

export type Area = "practice" | "design" | "data" | "paths" | "speaking";
/** One part of a subject, with the things in it that can be finished. `need` of them finish it. */
interface Unit { name: string; about: string; keys: string[]; need: number; href: string }
type Did = Map<string, { done: Set<string>; at: number }>;

const UNITS: Record<Area, () => Unit[]> = {
  practice: () => logicStages().map((s, i) => ({ name: s.name, about: s.goal, keys: s.ids, need: needed(s.ids.length), href: `/problems?as=student&stage=${i}` })),
  design: () => (Object.keys(GROUPS) as Group[]).map((g) => { const keys = DESIGNS.filter((t) => t.group === g).map((t) => t.id); return { name: GROUPS[g][0], about: GROUPS[g][1], keys, need: Math.ceil(keys.length / 2), href: `/design?as=student&group=${g}` }; }),
  data: () => (Object.keys(TRACKS) as TrackId[]).flatMap((t) => dataLevels(t).map((l, i) => ({ name: `${TRACKS[t].name}, ${l.name.toLowerCase().replace(/:.*/, "")}`, about: TRACKS[t].levels[i]!.name, keys: l.items.map((x) => x.id), need: toOpenNext(l.items.length), href: `/data-lab/${t}` }))),
  paths: () => PATHS.flatMap((p) => p.levels.map((l, i) => ({ name: `${p.name}, level ${i + 1}`, about: l.name, keys: [...l.chapters.map((c) => `${p.id}:${c.slug}`), `${p.id}:${levelKey(i)}`], need: l.chapters.length + 1, href: `/course/${p.id}` }))),
  speaking: () => (Object.keys(COURSES) as Course[]).flatMap((c) => COURSES[c].levels.map((l) => ({ name: `${COURSES[c].title}: ${l.title}`, about: l.about, keys: l.chapters.map((x) => keyOf(c, x.id)), need: l.chapters.length, href: `/communication/${c}` }))),
};
const ofRows = (rows: { user: unknown; at: Date; key: string | null }[]): Did => new Map([...Map.groupBy(rows, (r) => String(r.user))].map(([id, own]) => [id, { done: new Set(own.flatMap((r) => r.key ?? [])), at: Math.max(...own.map((r) => +new Date(r.at))) }]));
const DID: Record<Area, (ids: string[]) => Promise<Did>> = {
  practice: async (ids) => ofRows((await Solve.find({ user: { $in: ids } }).select("user problem solvedAt at").lean<SolveDoc[]>()).map((r) => ({ ...r, key: r.solvedAt ? r.problem : null }))),
  design: async (ids) => ofRows((await Design.find({ user: { $in: ids } }).select("user task solvedAt at").lean<DesignDoc[]>()).map((r) => ({ ...r, key: r.solvedAt ? r.task : null }))),
  data: async (ids) => ofRows((await DataLab.find({ user: { $in: ids } }).select("user task solvedAt at").lean<DataLabDoc[]>()).map((r) => ({ ...r, key: r.solvedAt ? r.task : null }))),
  paths: async (ids) => {
    const rows = await Journey.find({ _id: { $in: ids.flatMap((i) => PATHS.map((p) => journeyId(i, p.id))) } }).select("done at").lean(), out: Did = new Map();
    for (const r of rows) { const [user, path] = r._id.split(":") as [string, PathId], was = out.get(user) ?? { done: new Set<string>(), at: 0 }; for (const k of Object.keys(r.done ?? {})) if (passed(r.done, k)) was.done.add(`${path}:${k}`); was.at = Math.max(was.at, +new Date(r.at)); out.set(user, was); }
    return out;
  },
  speaking: async (ids) => new Map((await Speaking.find({ _id: { $in: ids } }).select("passed seen").lean<SpeakingDoc[]>()).map((r) => [r._id, { done: new Set(Object.keys(r.passed ?? {})), at: +new Date(r.seen) }])),
};

/** What a teacher needs to run one part of CodeCitadel: how far the class is in each step, and who hasn't begun. */
export async function manage(user: ReadyUser, area: Area, classId = "") {
  const classes = await Batch.find({ ...(user.role === "teacher" ? { teacherId: user.id } : {}), archivedAt: null }).select("name students").sort({ name: 1 }).lean<BatchDoc[]>(), chosen = classes.filter((c) => !classId || String(c._id) === classId);
  const home = new Map(chosen.flatMap((c) => c.students.map((s) => [String(s), String(c._id)] as const))), people = await User.find({ _id: { $in: [...home.keys()] }, role: "student" }).select("name photo").lean<UserDoc[]>();
  const did = await DID[area](people.map((p) => String(p._id))), units = UNITS[area](), total = units.reduce((n, u) => n + u.keys.length, 0), week = Date.now() - 7 * 86_400_000;
  const rows = people.map((p) => {
    const id = String(p._id), d = did.get(id), count = units.map((u) => u.keys.filter((k) => d?.done.has(k)).length), at = count.findLastIndex((n) => n > 0);
    return { id, name: p.name, photo: p.photo, classId: home.get(id)!, count, done: count.reduce((a, b) => a + b, 0), where: at < 0 ? "" : units[at]!.name, at: d ? new Date(d.at).toISOString() : null, began: Boolean(d), week: Boolean(d && d.at >= week) };
  }).sort((a, b) => b.done - a.done || Number(b.began) - Number(a.began) || a.name.localeCompare(b.name));
  return {
    classes: classes.map((c) => ({ id: String(c._id), name: c.name })), total,
    units: units.map(({ keys, need, ...u }, i) => ({ ...u, items: keys.length, finished: rows.filter((r) => r.count[i]! >= need).length, inside: rows.filter((r) => r.count[i]! > 0 && r.count[i]! < need).length })),
    rows: rows.map(({ count: _, ...r }) => r), began: rows.filter((r) => r.began).length, week: rows.filter((r) => r.week).length,
  };
}
export type Managed = Awaited<ReturnType<typeof manage>>;
