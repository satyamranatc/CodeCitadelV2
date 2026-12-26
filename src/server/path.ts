import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import { cache } from "react";
import { PATHS } from "@/lib/path";
import { chapterOpen, LEVEL_TRIES, levelKey, levelOpen, mixed, nextStop, passed, tally, testOf, type Done } from "@/lib/path/rules";
import type { Path, PathId } from "@/lib/path/types";
import type { ReadyUser } from "@/lib/session";
import { isStaffRole } from "@/lib/rbac";

/** One record for each person and course. `tries` counts the tests taken, which also decides which questions come next time. */
interface JourneyDoc { _id: string; done: Done; tries: Record<string, number>; at: Date; /** The day each test was first passed. Missing for those passed before this was kept. */ days?: Record<string, Date>; /** When the last test was passed. Missing for those who finished before this was kept. */ finishedAt?: Date }
/** What the guide said about a scene. Everybody who presses the same button gets it, so the free AI limit lasts for a whole class. */
interface GuideDoc { _id: string; text: string; at: Date }
const model = <D>(name: string, schema: Schema, collection: string) => (mongoose.models[name] ?? mongoose.model(name, schema, collection)) as unknown as Model<D>;
export const Journey = model<JourneyDoc>("Journey", new Schema({ _id: String, done: Schema.Types.Mixed, tries: Schema.Types.Mixed, days: Schema.Types.Mixed, at: Date, finishedAt: Date }, { minimize: false }), "journeys");
export const GuideAnswer = model<GuideDoc>("GuideAnswer", new Schema({ _id: String, text: String, at: Date }), "guideanswers");

export const pathOf = (id: string): Path | null => PATHS.find((p) => p.id === id) ?? null;
export const journeyId = (user: string, path: PathId) => `${user}:${path}`;
export const journeyOf = cache(async (user: string, path: PathId) => { const d = await Journey.findById(journeyId(user, path)).lean<JourneyDoc>(); return { done: d?.done ?? {}, tries: d?.tries ?? {}, at: d?.at ?? null, finishedAt: d?.finishedAt ?? null }; });

const clean = (p: Path) => ({ id: p.id, name: p.name, line: p.line, about: p.about, art: p.art });
/** All courses, for the page that lists them. */
export async function journeys(user: ReadyUser) {
  const rows = await Journey.find({ _id: { $in: PATHS.map((p) => journeyId(user.id, p.id)) } }).lean<JourneyDoc[]>(), by = new Map(rows.map((r) => [r._id, r]));
  return PATHS.map((p) => { const row = by.get(journeyId(user.id, p.id)), done = row?.done ?? {}; return { ...clean(p), ...tally(p, done), next: nextStop(p, done), started: Boolean(row), at: row ? +new Date(row.at) : 0, names: p.levels.map((l) => l.name), chapters: p.levels.reduce((n, l) => n + l.chapters.length, 0) }; });
}
export type JourneyCard = Awaited<ReturnType<typeof journeys>>[number];

/** The map of one course. */
export async function mapOf(user: ReadyUser, p: Path) {
  const staff = isStaffRole(user.role), { done } = await journeyOf(user.id, p.id);
  return { ...clean(p), ...tally(p, done), next: nextStop(p, done), levels: p.levels.map((l, i) => ({
    name: l.name, goal: l.goal, art: l.art, open: levelOpen(done, i, staff), passed: passed(done, levelKey(i)), best: done[levelKey(i)] ?? null, questions: testOf(l, "").length,
    chapters: l.chapters.map((c, at) => ({ slug: c.slug, title: c.title, hook: c.hook, scenes: c.steps.length, open: chapterOpen(p, done, i, at, staff), done: passed(done, c.slug), best: done[c.slug] ?? null })),
  })) };
}
export type PathMap = Awaited<ReturnType<typeof mapOf>>;

/** Everything a room needs: the scenes, and the questions of the test without their answers. Null when it doesn't exist, "closed" while it is locked. */
export async function roomOf(user: ReadyUser, p: Path, key: string) {
  const staff = isStaffRole(user.role), { done, tries } = await journeyOf(user.id, p.id), lv = /^level-(\d)$/.exec(key), at = lv ? Number(lv[1]) - 1 : p.levels.findIndex((l) => l.chapters.some((c) => c.slug === key)), level = p.levels[at];
  if (!level) return null;
  const i = lv ? -1 : level.chapters.findIndex((c) => c.slug === key), chapter = level.chapters[i];
  if (!(chapter ? chapterOpen(p, done, at, i, staff) : levelOpen(done, at, staff))) return "closed" as const;
  const round = tries[key] ?? 0, seed = `${key}:${round}`;
  return {
    path: clean(p), key, round, level: { n: at + 1, name: level.name }, at: i + 1, of: level.chapters.length, title: chapter?.title ?? `The test of level ${at + 1}`, hook: chapter?.hook ?? "Questions from every chapter of this level, mixed. Pass it and the next level opens.",
    steps: (chapter?.steps ?? []).map((s) => (s.kind === "check" ? { ...s, ...mixed(s, key) } : s)), test: testOf(chapter ?? level, seed).map((c) => { const { q, a } = mixed(c, seed); return { q, a }; }), best: done[key] ?? null, passed: passed(done, key), /** How often it may be taken in a day. Null is no limit. */ aDay: chapter || staff || passed(done, key) ? null : LEVEL_TRIES,
  };
}
export type PathRoomView = Exclude<Awaited<ReturnType<typeof roomOf>>, null | "closed">;
