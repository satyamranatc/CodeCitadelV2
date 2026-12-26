import type { Mood } from "@/components/aethria-mascot";
import type { PostKind } from "./types";

/** When Aethria asks somebody who has just liked a post to write a comment too, and in which words. The popup itself is in like-nudge.tsx. */

/** Kept in this browser only. `missed` is how often in a row nobody answered, `off` the day she was sent away, and `n` counts every visit, so that her words change. */
export interface Nudged { day: string; count: number; last: number; missed: number; off: string; n: number }
export const NOT_YET: Nudged = { day: "", count: 0, last: 0, missed: 0, off: "", n: 0 };
const MINUTE = 60_000, MOST_A_DAY = 6, MOST_MISSED = 3;

/** Liking ten posts in a row must stay ten quick taps. So she waits a minute, comes a few times a day, and takes silence for an answer. */
export const mayNudge = (m: Nudged, now: number, today: string) => m.off !== today && (m.day !== today || (m.count < MOST_A_DAY && m.missed < MOST_MISSED && Math.abs(now - m.last) >= MINUTE));
export const nudged = (m: Nudged, now: number, today: string): Nudged => ({ ...m, day: today, last: now, n: m.n + 1, ...(m.day === today ? { count: m.count + 1, missed: m.missed + 1 } : { count: 1, missed: 1 }) });
export const wrote = (m: Nudged): Nudged => ({ ...m, missed: 0 });
export const sentOff = (m: Nudged, today: string): Nudged => ({ ...m, off: today });

type Say = [mood: Mood, words: string];
/** `name` is what the writer is called, with "ji" for a teacher. */
export interface Liked { kind: PostKind; name: string; by: "learner" | "teacher" | "aethria"; comments: number }
const ANY = (n: string): Say[] => [
  ["love", `A like is a wave. A comment is a hug. Got one for ${n}?`],
  ["wink", `Psst! Tell ${n} what you liked. One line is enough.`],
  ["hop", `${n} would do a happy hop if you wrote something. I would.`],
  ["star", `Your heart landed! Now, what did you like the most?`],
];
const FIRST: Say = ["think", "So many eyes, and no words yet. Will you go first?"];
/** Some posts ask for something of their own. The rest are fine with a kind word. */
const OF: Partial<Record<PostKind, (n: string) => Say[]>> = {
  help: (n) => [["think", `${n} is stuck. Know even a little? Share it.`], ["wink", `Were you stuck here once too? Tell ${n} what helped.`]],
  win: (n) => [["hop", `Yay, a win! Say congratulations to ${n}?`], ["love", `Wins are better together. Write ${n} a line?`]],
  built: (n) => [["star", `${n} made this! Ask how it works?`], ["wink", `Tell ${n} which part you like best.`]],
  found: (n) => [["think", `Will you try it out? Tell ${n} how it goes.`]],
  pick: () => [["think", "Know this one already? Tell everybody how it was."]],
  placement: () => [["think", "A question about this one? Ask it right here."]],
};
/** To a learner she is a friend. To a teacher she is polite, and neither jokes nor judges. `ji` is a teacher's name, and empty for a learner. */
export function nudgeWords(p: Liked, ji: string, n: number): Say {
  const all: Say[] = ji ? [["calm", `${ji}, a line from you would mean a lot to ${p.by === "aethria" ? "everyone here" : p.name}.`], ["calm", p.by === "aethria" ? `${ji}, would you like to add a few words?` : `${ji}, would you like to write ${p.name} a few words?`]]
    : p.by === "aethria" ? [["love", "You liked my post! I’m blushing. Say something, I write back."], ["hop", "A heart for me? Now tell me what you think!"]]
    : p.by === "teacher" ? [["love", `Did it help you? ${p.name} would love to know.`], ["think", `Still a small doubt about it? Ask ${p.name} here.`]]
    : OF[p.kind]?.(p.name) ?? (p.comments ? ANY(p.name) : [FIRST, ...ANY(p.name)]);
  return all[n % all.length]!;
}
/** What she says once it is sent. */
export function thanksFor(p: Liked, ji: string, n: number): Say {
  const all: Say[] = ji ? [["calm", `Thank you, ${ji}. Your comment is posted.`]] : p.by === "aethria" ? [["love", "Got it! Give me a moment to write back."]] : p.kind === "help" ? [["star", `Sent! ${p.name} isn’t alone with it now.`]] : [["hop", "Sent! You just made somebody’s day."], ["love", "Sent! That was a kind thing to do."]];
  return all[n % all.length]!;
}
