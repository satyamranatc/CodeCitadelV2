import { dayKey } from "./format";

/** A student's first week is free. After it, practice tools stay open for those who share something three times a week: by Tuesday, by Thursday and by Sunday. */
export const GOAL = 3;
const DAY = 86_400_000;
/** The day the rule began. Students who had joined before it get their free week from here. */
const BEGAN = +new Date("2026-12-14T00:00:00+05:30");
/** When the free week of someone who joined at this moment is over. */
export const freeUntil = (joined: number) => Math.max(joined, BEGAN) + 7 * DAY;
/** The week and the part of it that a moment falls in, by the clock in India. `from` are the starts of the three parts. */
export function weekOf(now: Date) {
  const midnight = +new Date(`${dayKey(now)}T00:00:00+05:30`), weekday = (new Date(midnight + 5.5 * 3_600_000).getUTCDay() + 6) % 7, monday = midnight - weekday * DAY;
  const from = [monday, monday + 2 * DAY, monday + 4 * DAY], part = weekday < 2 ? 0 : weekday < 4 ? 1 : 2;
  return { monday, from, part, next: part === 2 ? monday + 7 * DAY : from[part + 1]! };
}
export interface Unlock { open: boolean; done: number; next: number; paused: boolean }
/** In the free week everything is open. Then one post opens it all for this part of the week. Posting ahead counts too, so three on Monday cover the week. */
export function unlockFrom(posts: number[], now: Date, joined: number, paused = false): Unlock {
  const w = weekOf(now), mine = posts.filter((t) => t >= w.monday);
  const free = freeUntil(joined);
  return { open: +now < free || mine.length > w.part || mine.some((t) => t >= w.from[w.part]!), done: Math.min(GOAL, mine.length), next: w.next, paused };
}
/** "hi" doesn't count. A sentence, a photo or some code does. */
export const counts = (p: { text: string; code: string; image: unknown }) => Boolean(p.image) || p.code.trim().length >= 20 || (p.text.replace(/https?:\/\/\S+/g, "").match(/[\p{L}\p{M}]/gu) ?? []).length >= 15;

/** What a locked tool is called, by its address. */
export const LOCKED: [href: string, name: string][] = [["/labs", "Labs"], ["/problems", "Practice"], ["/data-lab", "Data Analytics Labs"], ["/career", "Career"], ["/notes", "Notes"], ["/practice", "Practice"], ["/design", "Design practice"], ["/leaderboard", "Leaderboard"]];
export const lockedName = (path: string) => LOCKED.find(([href]) => path === href || path.startsWith(`${href}/`))?.[1] ?? null;
export const JOKES = [
  ["🙈", "{tool} is hiding from you", "It says you only visit when you need something. Post in the community and it will come out."],
  ["🔑", "Oops, the key is in the community", "One post opens the door. A doubt, a tiny win, even your weirdest bug will do."],
  ["🥺", "{tool} misses your posts", "It isn’t angry. It’s just disappointed. Share one thing you learnt and all is forgiven."],
  ["🍵", "Chai break! {tool} is on strike", "Its demand is simple: one post from you. No negotiations, biscuits accepted."],
  ["🦥", "Even the sloth has posted this week", "Don’t lose to a sloth. Share a photo, some code or a doubt, and {tool} opens right up."],
  ["👻", "Are you a ghost?", "You’re here, but the community hasn’t seen you. Post something to prove you’re human."],
] as const;
/** The message changes through the week, and stays the same on one screen. */
export const jokeFor = (u: Unlock, tool: string) => JOKES[(Math.floor(u.next / 86_400_000) + tool.length + u.done) % JOKES.length]!;
