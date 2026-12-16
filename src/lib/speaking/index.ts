import type { ArtName } from "../roadmaps";
import { ENGLISH } from "./english";
import { EXPLAIN } from "./explain";
import type { Course, Level } from "./rules";

export const COURSES: Record<Course, { title: string; about: string; art: ArtName; levels: Level[] }> = {
  english: { title: "Talk in English", about: "A spoken English course, from your first sentence to a job interview.", art: "bubble", levels: ENGLISH },
  explain: { title: "Explain a topic", about: "Learn to answer any technical question, also the ones you don’t know.", art: "target", levels: EXPLAIN },
};
export const isCourse = (s: string): s is Course => s === "english" || s === "explain";
export * from "./rules";
export function find(course: Course, id: string) {
  for (const [level, l] of COURSES[course].levels.entries()) { const at = l.chapters.findIndex((c) => c.id === id); if (at >= 0) return { level, at, chapter: l.chapters[at]! }; }
  return null;
}
export const keyOf = (course: Course, id: string) => `${course}_${id}`;
const levelDone = (course: Course, level: number, passed: Set<string>) => passed.has(keyOf(course, COURSES[course].levels[level]!.chapters.at(-1)!.id));
/** Levels open one after the other, and so do the chapters inside. The last talk of an open level can be tried at any time. */
export function isOpen(course: Course, id: string, passed: Set<string>) {
  const f = find(course, id); if (!f) return false;
  if (f.level > 0 && !levelDone(course, f.level - 1, passed)) return false;
  return Boolean(f.at === 0 || f.chapter.final || passed.has(keyOf(course, id)) || levelDone(course, f.level, passed) || passed.has(keyOf(course, COURSES[course].levels[f.level]!.chapters[f.at - 1]!.id)));
}
/** What comes next: the first chapter that is open and not passed. Chapters of a level whose last talk is done are extra. */
export function nextUp(course: Course, passed: Set<string>) {
  for (const [i, l] of COURSES[course].levels.entries()) if (!levelDone(course, i, passed)) return { level: i, chapter: l.chapters.find((c) => !passed.has(keyOf(course, c.id)))! };
  return null;
}
export const levelsDone = (course: Course, passed: Set<string>) => COURSES[course].levels.filter((_, i) => levelDone(course, i, passed)).length;

