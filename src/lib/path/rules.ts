import { SHORTCUT } from "./keys";
import type { Chapter, Check, Level, Path, Stage } from "./types";

/** What somebody has done in one course. A key is a chapter's address, or `level-2` for the test that ends a level. The value is their best share of right answers. */
export type Done = Record<string, number>;
/** Three of five opens the next chapter. The test at the end of a level asks for a little more. */
export const PASS = 0.6, LEVEL_PASS = 0.66;
/** How many questions from each chapter come back in the test of its level. */
export const EACH = 3;
/** Tries a day at the test of one level, until it is passed. A chapter's test has no limit: it is there to learn from. */
export const LEVEL_TRIES = 5;
export const levelKey = (i: number) => `level-${i + 1}`;
export const passed = (done: Done, key: string) => (done[key] ?? 0) >= (key.startsWith("level-") ? LEVEL_PASS : PASS);
/** A level opens when the test of the one before is passed, and a chapter when the one before it is. Someone who knows a level already can take its test at once. */
export const levelOpen = (done: Done, i: number, staff = false) => staff || i === 0 || passed(done, levelKey(i - 1)) || passed(done, levelKey(i));
export function chapterOpen(path: Path, done: Done, level: number, at: number, staff = false) {
  return staff || (levelOpen(done, level) && (at === 0 || passed(done, levelKey(level)) || passed(done, path.levels[level]!.chapters[at - 1]!.slug) || passed(done, path.levels[level]!.chapters[at]!.slug)));
}
export const chaptersOf = (path: Path) => path.levels.flatMap((l, level) => l.chapters.map((c, at) => ({ c, level, at })));
/** The next thing to do, or null when everything is passed. */
export function nextStop(path: Path, done: Done): { level: number; key: string; title: string; test: boolean } | null {
  for (const [i, l] of path.levels.entries()) {
    if (passed(done, levelKey(i))) continue;
    const c = l.chapters.find((x) => !passed(done, x.slug));
    return c ? { level: i, key: c.slug, title: c.title, test: false } : { level: i, key: levelKey(i), title: `The test of level ${i + 1}`, test: true };
  }
  return null;
}
/** Chapters and level tests passed. A chapter skipped by passing its level counts too. */
export function tally(path: Path, done: Done) {
  const total = path.levels.reduce((n, l) => n + l.chapters.length + 1, 0), got = path.levels.reduce((n, l, i) => { const all = passed(done, levelKey(i)); return n + Number(all) + l.chapters.filter((c) => all || passed(done, c.slug)).length; }, 0);
  return { got, total, percent: Math.round((got / total) * 100), levels: path.levels.filter((_, i) => passed(done, levelKey(i))).length };
}

const seedOf = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/** The same seed always gives the same order, so the server knows which answer was which without storing anything. */
export function shuffle<T>(list: T[], seed: string): T[] {
  const a = [...list]; let h = seedOf(seed) || 1;
  for (let i = a.length - 1; i > 0; i--) { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; const j = h % (i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}
/** A question as it is shown, and where its right answer went. */
export const mixed = (c: Check, seed: string) => { const a = shuffle(c.a, seed + c.q); return { q: c.q, a, right: a.indexOf(c.a[0]!) }; };
/** The questions of a test, in order. A level's test takes a few from each of its chapters. */
export function testOf(part: Chapter | Level, seed: string): Check[] { return "test" in part ? part.test : shuffle(part.chapters.flatMap((c) => shuffle(c.test, seed + c.slug).slice(0, EACH)), seed); }
const shown = (s?: Stage): string[] => (s?.v === "pics" ? [`On Windows: ${s.win.map((p) => p.say).join(" ")}`, `On a Mac: ${s.mac.map((p) => p.say).join(" ")}`] : s?.v === "keys" ? s.ids.map((id) => { const k = SHORTCUT[id]!; return `${k.name}: Windows ${k.win?.join(" + ") ?? "has none"}, Mac ${k.mac?.join(" + ") ?? "has none"}`; }) : s?.v === "work" ? s.rows.map(([what, sum, is, why]) => `${what}: ${sum ? `${sum} = ` : ""}${is}. ${why ?? ""}`) : s?.v === "code" ? [`Python:\n${s.code}\nIt prints:\n${s.out}`, s.task ? `Exercise: ${s.task}` : ""] : []);
/** Words a scene is made of, for the guide to read. */
export const textOf = (c: Chapter, at: number) => { const s = c.steps[at]; return !s ? c.hook : s.kind === "check" ? `Question: ${s.q}\nRight answer: ${s.a[0]}. ${s.why}` : [s.title, ...s.say, s.keep ?? "", s.stage?.v === "git" ? `Task: ${s.stage.task}` : "", ...shown(s.stage)].filter(Boolean).join("\n"); };
