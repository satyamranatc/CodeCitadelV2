import type { QuestionDoc } from "./types";

/** What is needed to tell whether two questions are the same one in other words. */
export type Asked = Pick<QuestionDoc, "question" | "questionType" | "options"> & Partial<Pick<QuestionDoc, "codeSnippet" | "imageUrl" | "correctAnswer">>;

/** Words every question has. */
const EMPTY = new Set("a an the of in on at to for from by with and or is are was be been will would can could do does did has have what which who how when where why whose that this these those it its following given below above correct right option options answer choose select pick identify find tell name true statement used use uses using called known as if you we your one".split(" "));
const squash = (s = "") => s.toLowerCase().replace(/\s+/g, " ").trim();
const root = (w: string) => (w.length > 4 ? w.replace(/(ing|ed|es|s|e)$/, "") : w);
export const wordsOf = (s: string) => new Set((s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => !EMPTY.has(w)).map(root));
/** Numbers and signs carry the meaning in code, so they have to be the same, in the same order. */
const signsOf = (s: string) => (s.match(/\d+|[^\s\p{L}\p{M}\d.,;:?!'"`“”‘’()[\]{}_–—]/gu) ?? []).join(" ");
/** Small words that turn a question around. One "not" is enough to make it another question. */
const turnsOf = (s: string) => [...new Set((s.toLowerCase().replace(/\bcan ?not\b|n[’']t\b/g, " not ").match(/\b(not|never|no|except|without|incorrect|false|wrong|least|most|first|last|minimum|maximum|smallest|largest|before|after)\b/g) ?? []))].sort().join(" ");
const share = (a: Set<string>, b: Set<string>) => { let both = 0; for (const w of a) if (b.has(w)) both++; return both / (a.size + b.size - both || 1); };

/**
 * Puts questions that ask the same thing together, keeping the order they came in. AI words a question a little differently every
 * time, so a match needs the same answer, code and numbers, and nearly the same words. Anything less sure stays apart.
 */
export function groupRepeats<T extends Asked>(list: readonly T[]): T[][] {
  const groups: T[][] = [], shelf = new Map<string, { words: Set<string>; text: string; group: T[] }[]>();
  for (const q of list) {
    const coding = q.questionType === "practical", text = squash(q.question), words = wordsOf(q.question), answer = coding ? "" : squash(q.options.find((o) => o.id === q.correctAnswer)?.text);
    const key = JSON.stringify([coding, answer, coding ? "" : squash(q.codeSnippet), q.imageUrl ?? "", signsOf(q.question), turnsOf(q.question)]), near = shelf.get(key) ?? [];
    const same = near.find((x) => x.text === text || (words.size > 1 && x.words.size > 1 && share(words, x.words) >= (coding ? 0.85 : 0.75)));
    if (same) same.group.push(q);
    else { const group = [q]; groups.push(group); near.push({ words, text, group }); shelf.set(key, near); }
  }
  return groups;
}
/** The new questions that aren't already in `old`, and aren't said twice among themselves. */
export function onlyNew<T extends Asked>(fresh: readonly T[], old: readonly Asked[]): T[] {
  const had = new Set<Asked>(old);
  return groupRepeats<Asked>([...old, ...fresh]).flatMap((g) => (had.has(g[0]!) ? [] : [g[0] as T]));
}

export const ORDERS = { mix: "A fair mix of the tests", hard: "The ones students got wrong most", rest: "The ones used least" } as const;
export type Order = keyof typeof ORDERS;
/** One question of the bank: the newest copy, every test it was in, and how often it was answered wrongly (null: never answered). */
export interface Banked { exams: string[]; wrong: number | null }
/** Picks `count` of them. The mix takes one from each chosen test in turn, so a long test doesn't push out a short one. */
export function pickFor<T extends Banked>(pool: readonly T[], exams: readonly string[], count: number, order: Order, random: () => number = Math.random): T[] {
  const list = pool.map((q) => [random(), q] as const).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  if (order === "hard") return list.sort((a, b) => (b.wrong ?? -1) - (a.wrong ?? -1)).slice(0, count);
  if (order === "rest") return list.sort((a, b) => a.exams.length - b.exams.length).slice(0, count);
  const taken = new Set<T>(), want = Math.min(count, list.length);
  while (taken.size < want) { const before = taken.size; for (const e of exams) { const q = taken.size < want && list.find((x) => !taken.has(x) && x.exams.includes(e)); if (q) taken.add(q); } if (taken.size === before) break; }
  return [...taken];
}
