import { ALGORITHMS, FIND, THINK } from "./algorithms";
import { KEEP, STRUCTURES, TREES } from "./structures";
import type { Topic } from "./types";

/** The order to learn them in. */
export const GROUPS: [name: string, about: string][] = [
  [KEEP, "Five ways to keep data, and what each one is good at."],
  [FIND, "Find one thing quickly, and put many things in order."],
  [THINK, "Five ideas that solve hundreds of interview questions."],
  [TREES, "Data with branches, and finding the way on a map."],
];
export const TOPICS: Topic[] = GROUPS.flatMap(([g]) => [...STRUCTURES, ...ALGORITHMS].filter((t) => t.group === g));
export const topicOf = (slug: string) => TOPICS.find((t) => t.slug === slug);

/** The code as lines, and which line each mark stands on. */
export function readCode(code: string) {
  const marks: Record<string, number> = {}, lines = code.split("\n").map((l, i) => { const m = /\s*~([\w,]+)$/.exec(l); if (!m) return l; for (const k of m[1]!.split(",")) marks[k] = i; return l.slice(0, m.index); });
  return { lines, marks };
}

/** Questions of the workbook that use the same idea. */
export const ALSO: Record<string, string[]> = {
  arrays: ["5-insert-in-the-middle", "5-rotate-left", "5-second-largest"], stacks: ["4-reverse-it", "5-list-palindrome"], "hash-tables": ["7-duplicates-with-a-set", "7-count-characters", "7-count-words-in-a-sentence"],
  "linear-search": ["5-second-smallest", "5-count-positive-in-a-list"], "bubble-sort": ["6-all-pairs", "6-duplicates-with-nested-loops"], "merge-sort": ["5-merge-two-lists"],
  "two-pointers": ["5-pairs-with-a-target", "4-palindrome", "5-list-palindrome"], recursion: ["9-factorial-by-recursion", "9-sum-by-recursion", "9-palindrome-by-recursion"], "dynamic-programming": ["9-climbing-stairs", "9-fibonacci-by-recursion"],
};
