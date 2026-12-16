import type { ArtName } from "../roadmaps";
import { HARD, SUBJECTS } from "./subjects";

/** Everything the browser needs. The courses themselves are big, and stay on the server. */
export type Course = "english" | "explain";
export interface Goal { /** What the coach listens for, as one thing that can be heard. */ can: string; /** The same for the student, in a few words. */ short: string; asks: string[] }
export interface Chapter { id: string; title: string; why: string; /** The idea once more in Hinglish, for beginners. */ hi?: string; /** The parts of a good answer, each with an example. */ how: [string, string][]; /** What people say, what to say, and why. */ slips: [string, string, string][]; borrow: string[]; goals: Goal[]; /** Finishes its level. Someone who knows the level already can go straight to it. */ final?: true }
export interface Level { title: string; about: string; art: ArtName; chapters: Chapter[] }

/* ---- One chapter, answer by answer ---- */
/** Once can be luck. The coach is satisfied with a goal when it was right in two different answers. */
export const NEED = 2;
export interface Place { hits: number[]; asked: number[]; goal: number; ask: string; /** The sentence to say again, or that the same question is being tried again. */ again: string; tries: number; n: number; subject: string }
const LEAST = { ordinary: 3, final: 4 };

function question(c: Chapter, p: Pick<Place, "hits" | "asked" | "n">, subject: string) {
  // The goal that needs it most, and the question heard least.
  let goal = 0; for (let i = 1; i < c.goals.length; i++) if (p.hits[i]! < p.hits[goal]! || (p.hits[i] === p.hits[goal] && p.asked[i]! < p.asked[goal]!)) goal = i;
  const s = SUBJECTS[subject] ?? SUBJECTS.python!, g = c.goals[goal]!, at = p.n, text = g.asks[p.asked[goal]! % g.asks.length]!.replace(/\{(\w+)\}/g, (_, k: string) => { const l = k === "hard" ? HARD : s[k as "thing"]; return l[at % l.length]!; });
  return { goal, ask: text[0]!.toUpperCase() + text.slice(1) };
}
/** Where someone is in a chapter. A new person, or a new subject, gets a new question. The same on the server and on the screen. */
export function placeOf(c: Chapter, old: Place | null | undefined, subject = ""): Place {
  if (old && old.hits.length === c.goals.length && old.subject === subject && old.ask) return old;
  const base = { hits: old?.hits.length === c.goals.length ? old.hits : c.goals.map(() => 0), asked: old?.asked.length === c.goals.length ? old.asked : c.goals.map(() => 0), n: old?.n ?? 0 };
  return { ...base, ...question(c, base, subject), again: "", tries: 0, subject };
}
export const percentOf = (hits: number[]) => (hits.length ? Math.round((hits.reduce((a, b) => a + Math.min(NEED, b), 0) / (hits.length * NEED)) * 100) : 0);
export const onwards = (c: Chapter, p: Place): Place => { const base = { hits: p.hits, asked: p.asked.map((n, i) => n + (i === p.goal ? 1 : 0)), n: p.n + 1 }; return { ...base, ...question(c, base, p.subject), again: "", tries: 0, subject: p.subject }; };
/** Adds what the coach heard: 1 for a goal that was right, -1 for one that was tried and went wrong. */
export function mark(c: Chapter, p: Place, marks: number[], clean: boolean) {
  const hits = p.hits.map((h, i) => Math.max(0, Math.min(NEED, h + Math.sign(marks[i] ?? 0))));
  return { hits, done: clean && hits.every((h) => h >= NEED) && p.n + 1 >= (c.final ? LEAST.final : LEAST.ordinary) };
}

/* ---- What was heard ---- */
/** Only the words. A microphone can't hear a comma or a capital letter, so neither ever counts. */
export const heard = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}\p{M}'+#]+/gu, " ").trim();
const SHORT: [RegExp, string][] = [[/\b(i)'m\b/g, "$1 am"], [/\b(he|she|it|that|what|where|who)'s\b/g, "$1 is"], [/\b(you|we|they)'re\b/g, "$1 are"], [/\b(i|you|we|they)'ve\b/g, "$1 have"], [/\b(\w+)'ll\b/g, "$1 will"], [/\bcan't\b/g, "can not"], [/\bwon't\b/g, "will not"], [/\bcannot\b/g, "can not"], [/n't\b/g, " not"]];
export const same = (a: string, b: string) => heard(a) === heard(b);
/** How much of `want` was said, in order, from 0 to 1. Decides a repeated sentence without asking the AI. */
export function closeness(said: string, want: string) {
  const words = (s: string) => SHORT.reduce((t, [a, b]) => t.replace(a, b), heard(s)).split(" ").filter(Boolean), a = words(said), b = words(want); if (!b.length) return 0;
  let row = new Array<number>(b.length + 1).fill(0);
  for (const w of a) { const next = [0]; for (let j = 1; j <= b.length; j++) next[j] = w === b[j - 1] ? row[j - 1]! + 1 : Math.max(row[j]!, next[j - 1]!); row = next; }
  return row[b.length]! / b.length;
}
const WRITING = /\b(comma|punctuat\w*|full stop|period|capital(?:i[sz]\w*)?|uppercase|lowercase|apostrophe|question mark|hyphen|spelling|spelt|spelled|typo)\b/i;
/** The AI is told to judge only what can be heard. This makes sure of it, and drops a "correction" that has the same words. */
export function onlySpeech<T extends { wrong: string; nicer: string }>(f: T, said: string): T {
  const wrong = f.wrong.split(/(?<=[.!?।])\s+/).filter((s) => !WRITING.test(s)).join(" ").trim();
  return !wrong || (f.nicer && same(f.nicer, said)) ? { ...f, wrong: "", nicer: "" } : { ...f, wrong };
}
