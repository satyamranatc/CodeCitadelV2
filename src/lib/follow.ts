import type { Mood } from "@/components/aethria-mascot";

/** When Aethria may ask a student to follow CodeCitadel on Instagram, and in which words. The bubble itself is in aethria-roams.tsx. */

/** Instagram doesn't say who follows, so what somebody answered is all it knows. Kept in this browser only. `next` is the first day it may ask again. */
export interface Follow { done: boolean; next: string; asked: number }
export const NOT_ASKED: Follow = { done: false, next: "", asked: 0 };
export type Reply = "yes" | "later" | "none" | "busy";

const LATER_DAYS = 30, QUIET_DAYS = 4;
const plus = (day: string, days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);

/** Never beside exams and marks, even where it may walk. Days are written as 2026-12-25, so they compare as words. */
export const mayAsk = (f: Follow, path: string, today: string) => !f.done && today >= f.next && !/^\/(exams|results|leaderboard)?$/.test(path);
/** Following ends it for good. "Maybe later" is a month. Without an answer it waits a few days, and longer each time. When it wasn't the moment to ask at all, tomorrow is another day. */
export const replied = (f: Follow, how: Reply, today: string): Follow =>
  how === "yes" ? { ...f, done: true } : how === "later" ? { ...f, next: plus(today, LATER_DAYS) } : how === "busy" ? { ...f, next: plus(today, 1) } : { ...f, asked: f.asked + 1, next: plus(today, Math.min(LATER_DAYS, QUIET_DAYS * (f.asked + 1))) };

/** Each time another way, with a face to go with it. All of them are heard before one comes back. */
export const ASKS: [mood: Mood, words: string][] = [
  ["love", "I have one tiny wish. Will you follow us on Instagram?"],
  ["think", "I’m counting our friends on Instagram. May I count you too?"],
  ["sing", "La la la, we’re on Instagram, la la la. Will you come along?"],
  ["wink", "Psst. We’re on Instagram now. Only if you feel like it."],
  ["juggle", "Look, three planets! Also, we’re on Instagram. Smooth, right?"],
  ["hop", "If you follow us on Instagram, I’ll do a happy hop. I may do it anyway."],
  ["star", "You have good taste. I can tell. Want to follow us on Instagram?"],
  ["cool", "I asked my mirror who should follow us on Instagram. It said you."],
];
export const askFor = (f: Follow) => ASKS[f.asked % ASKS.length]!;
/** What it says to an answer. No is as welcome as yes. */
export const THANKS: Record<"follow" | "already" | "later", [mood: Mood, words: string][]> = {
  follow: [["love", "Yay! See you over there."], ["hop", "Happy hop, as promised!"], ["spin", "You just made my day. Thank you!"]],
  already: [["star", "I knew I liked you."], ["love", "Oh, it was you all along! Thank you."]],
  later: [["wink", "No problem at all. Back to the good stuff."], ["love", "That’s okay. We’re friends either way."]],
};
