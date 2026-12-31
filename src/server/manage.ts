import "server-only";
import { Classwork, DataLab, Design, Solve, Speaking, Submission, User } from "@/lib/models";
import { isReady, SUBJECTS } from "@/lib/notes";
import { DATA_TRACKS, toOpenNext, trackHref, TRACKS, type TrackId } from "@/lib/data-lab";
import { GROUPS, TASKS as DESIGNS, type Group } from "@/lib/design/tasks";
import { needed } from "@/lib/logic";
import { PATHS } from "@/lib/path";
import { levelKey, passed } from "@/lib/path/rules";
import type { PathId } from "@/lib/path/types";
import type { ReadyUser } from "@/lib/session";
import { COURSES, keyOf, type Course } from "@/lib/speaking";
import type { ClassworkDoc, DataLabDoc, DesignDoc, SolveDoc, SpeakingDoc, SubmissionDoc, UserDoc } from "@/lib/types";
import { dataLevels } from "./data-lab";
import { labStudents } from "./labs";
import { logicStages } from "./logic";
import { Journey, journeyId } from "./path";
import { readingBy } from "./reading";
import { classesTaught } from "./taught";

export type Area = "practice" | "design" | "javascript" | "react" | "data" | "paths" | "speaking" | "notes";
interface Item { key: string; name: string; href: string }
/** One part of a subject, with the things in it that can be finished. `need` of them finish it. */
interface Unit { name: string; about: string; items: Item[]; need: number }
/** `tried` holds what was begun and isn't right yet. */
interface Work { done: Set<string>; tried: Set<string>; at: number }
type Did = Map<string, Work>;

const trackUnits = (tracks: TrackId[]) => tracks.flatMap((t) => dataLevels(t).map((l, i): Unit => ({ name: tracks.length > 1 ? `${TRACKS[t].name}, level ${i + 1}` : `Level ${i + 1}`, about: TRACKS[t].levels[i]!.name, items: l.items.map((x) => ({ key: x.id, name: x.title, href: `${trackHref(t)}/${x.id}` })), need: toOpenNext(l.items.length) })));
const UNITS: Record<Area, () => Unit[]> = {
  practice: () => logicStages().map((s) => ({ name: s.name, about: s.goal, items: s.items.map((p) => ({ key: p.id, name: p.title, href: `/problems/${p.id}` })), need: needed(s.items.length) })),
  design: () => (Object.keys(GROUPS) as Group[]).map((g) => { const items = DESIGNS.filter((t) => t.group === g).map((t) => ({ key: t.id, name: t.title, href: `/design/${t.id}` })); return { name: GROUPS[g][0], about: GROUPS[g][1], items, need: Math.ceil(items.length / 2) }; }),
  javascript: () => trackUnits(["javascript"]), react: () => trackUnits(["react"]), data: () => trackUnits(DATA_TRACKS),
  paths: () => PATHS.flatMap((p) => p.levels.map((l, i) => ({ name: `${p.name}, level ${i + 1}`, about: l.name, items: [...l.chapters.map((c) => ({ key: `${p.id}:${c.slug}`, name: c.title, href: `/course/${p.id}/${c.slug}` })), { key: `${p.id}:${levelKey(i)}`, name: "Level test", href: `/course/${p.id}` }], need: l.chapters.length + 1 }))),
  speaking: () => (Object.keys(COURSES) as Course[]).flatMap((c) => COURSES[c].levels.map((l) => ({ name: `${COURSES[c].title}: ${l.title}`, about: l.about, items: l.chapters.map((x) => ({ key: keyOf(c, x.id), name: x.title, href: `/communication/${c}/${x.id}` })), need: l.chapters.length }))),
  notes: () => SUBJECTS.filter(isReady).map((s) => { const items = s.chapters.filter((c) => c.body).map((c) => ({ key: `${s.slug}/${c.slug}`, name: c.title, href: `/notes/${s.slug}/${c.slug}` })); return { name: s.name, about: `${items.length} chapters`, items, need: items.length }; }),
};
const ofRows = (rows: { user: unknown; at: Date; key: string; ok: boolean }[]): Did => new Map([...Map.groupBy(rows, (r) => String(r.user))].map(([id, own]) => {
  const done = new Set(own.flatMap((r) => (r.ok ? r.key : [])));
  return [id, { done, tried: new Set(own.flatMap((r) => (done.has(r.key) ? [] : r.key))), at: Math.max(...own.map((r) => +new Date(r.at))) }];
}));
const tracked = async (ids: string[], track: TrackId | { $in: TrackId[] }) => ofRows((await DataLab.find({ user: { $in: ids }, track }).select("user task solvedAt at").lean<DataLabDoc[]>()).map((r) => ({ ...r, key: r.task, ok: Boolean(r.solvedAt) })));
const DID: Record<Area, (ids: string[]) => Promise<Did>> = {
  practice: async (ids) => ofRows((await Solve.find({ user: { $in: ids } }).select("user problem solvedAt at").lean<SolveDoc[]>()).map((r) => ({ ...r, key: r.problem, ok: Boolean(r.solvedAt) }))),
  design: async (ids) => ofRows((await Design.find({ user: { $in: ids } }).select("user task solvedAt at").lean<DesignDoc[]>()).map((r) => ({ ...r, key: r.task, ok: Boolean(r.solvedAt) }))),
  javascript: (ids) => tracked(ids, "javascript"), react: (ids) => tracked(ids, "react"), data: (ids) => tracked(ids, { $in: DATA_TRACKS }),
  paths: async (ids) => {
    const rows = await Journey.find({ _id: { $in: ids.flatMap((i) => PATHS.map((p) => journeyId(i, p.id))) } }).select("done at").lean(), out: Did = new Map();
    for (const r of rows) { const [user, path] = r._id.split(":") as [string, PathId], was = out.get(user) ?? { done: new Set<string>(), tried: new Set<string>(), at: 0 }; for (const k of Object.keys(r.done ?? {})) (passed(r.done, k) ? was.done : was.tried).add(`${path}:${k}`); was.at = Math.max(was.at, +new Date(r.at)); out.set(user, was); }
    return out;
  },
  speaking: async (ids) => new Map((await Speaking.find({ _id: { $in: ids } }).select("passed seen").lean<SpeakingDoc[]>()).map((r) => [r._id, { done: new Set(Object.keys(r.passed ?? {})), tried: new Set<string>(), at: +new Date(r.seen) }])),
  notes: readingBy,
};

/** What a teacher needs to run one part of CodeCitadel: how far the class is in each step, and who hasn't begun. With `unit`, the report is about that step alone. */
export async function manage(user: ReadyUser, area: Area, classId = "", unit = -1) {
  const classes = await classesTaught(user), chosen = classes.filter((c) => !classId || String(c._id) === classId);
  const home = new Map(chosen.flatMap((c) => c.students.map((s) => [String(s), String(c._id)] as const))), ids = [...home.keys()];
  const [people, did] = await Promise.all([User.find({ _id: { $in: ids }, role: "student" }).select("name photo").lean<UserDoc[]>(), DID[area](ids)]), all = UNITS[area](), one = all[unit] ?? null, units = one ? [one] : all, total = units.reduce((n, u) => n + u.items.length, 0), week = Date.now() - 7 * 86_400_000;
  const rows = people.map((p) => {
    const id = String(p._id), d = did.get(id), count = units.map((u) => u.items.filter((k) => d?.done.has(k.key)).length), at = count.findLastIndex((n) => n > 0), stuck = units.flatMap((u) => u.items.filter((k) => d?.tried.has(k.key)).map((k) => k.name)), done = count.reduce((a, b) => a + b, 0);
    const began = one ? done + stuck.length > 0 : Boolean(d);
    return { id, name: p.name, photo: p.photo, classId: home.get(id)!, count, done, stuck, where: at < 0 ? "" : units[at]!.name, at: d ? new Date(d.at).toISOString() : null, began, week: Boolean(d && d.at >= week) };
  }).sort((a, b) => b.done - a.done || Number(b.began) - Number(a.began) || a.name.localeCompare(b.name));
  return {
    classes: classes.map((c) => ({ id: String(c._id), name: c.name })), total,
    units: units.map(({ items, need, ...u }, i) => ({ ...u, items: items.length, finished: rows.filter((r) => r.count[i]! >= need).length, inside: rows.filter((r) => r.count[i]! > 0 && r.count[i]! < need).length })),
    items: one ? one.items.map(({ key, ...x }) => { let done = 0, stuck = 0; for (const p of people) { const d = did.get(String(p._id)); if (d?.done.has(key)) done++; else if (d?.tried.has(key)) stuck++; } return { ...x, done, stuck }; }) : null,
    rows: rows.map(({ count: _, ...r }) => r), began: rows.filter((r) => r.began).length, week: rows.filter((r) => r.week).length,
  };
}
export type Managed = Awaited<ReturnType<typeof manage>>;

/** The teachers' side of Labs: who writes code, in which language, and how the coding problems they gave are going. The code itself stays private. */
export async function manageLabs(user: ReadyUser, classId = "") {
  const classes = await classesTaught(user), chosen = classes.filter((c) => !classId || String(c._id) === classId), home = new Map(chosen.flatMap((c) => c.students.map((s) => [String(s), String(c._id)] as const)));
  const given = async () => {
    const work = await Classwork.find({ batch: { $in: chosen.map((c) => c._id) }, type: "assignment", status: "published", code: { $ne: null } }).select("title batch dueAt code.lang").sort({ createdAt: -1 }).limit(10).lean<ClassworkDoc[]>();
    return [work, work.length ? await Submission.find({ classwork: { $in: work.map((w) => w._id) }, status: { $ne: "draft" } }).select("classwork student check.passed check.total").lean<SubmissionDoc[]>() : []] as const;
  };
  const [everyone, [work, subs]] = await Promise.all([labStudents(user), given()]), rows = everyone.filter((r) => home.has(r.id)).map((r) => ({ ...r, classId: home.get(r.id)! })), langs = new Map<string, { seconds: number; people: number }>();
  for (const r of rows) for (const [k, v] of Object.entries(r.langs)) { const was = langs.get(k) ?? { seconds: 0, people: 0 }; langs.set(k, { seconds: was.seconds + v, people: was.people + 1 }); }
  return {
    classes: classes.map((c) => ({ id: String(c._id), name: c.name })), rows, langs: [...langs].map(([key, v]) => ({ key, ...v })).sort((a, b) => b.seconds - a.seconds),
    work: work.map((w) => { const c = chosen.find((x) => String(x._id) === String(w.batch))!, inside = new Set(c.students.map(String)), own = subs.filter((s) => String(s.classwork) === String(w._id) && inside.has(String(s.student))); return { id: String(w._id), classId: String(w.batch), where: c.name, title: w.title, lang: w.code!.lang, due: w.dueAt ? new Date(w.dueAt).toISOString() : null, in: own.length, of: inside.size, right: own.filter((s) => s.check && s.check.total > 0 && s.check.passed === s.check.total).length }; }),
  };
}
