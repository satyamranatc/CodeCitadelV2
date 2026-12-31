import { dayKey, fmtDay, fmtTimeShort } from "./format";

/*
 * Community participation. A student's learning tools stay open while they keep sharing in the community.
 * Every good post is worth 56 hours (a week shared by three posts), and posts add up: two give 112 hours, three a week.
 * A post made while there is time left adds to it. One made after the time ran out starts fresh from that post, so nobody
 * pays back missed time and one post always opens everything again. Time can be saved up to seven days ahead.
 * Classes, live class, exams and the community never close.
 */
const HOUR = 3_600_000, DAY = 24 * HOUR;
/** How long one counted post keeps everything open. */
export const CREDIT = 56 * HOUR;
/** Time can't be saved up beyond this, counted from the newest post. */
export const BANK = 7 * DAY;
/** How long it stays open after a good post that our own check couldn't read, because the AI was busy or away. */
export const GRACE = DAY;
/** The day this rule began. Everyone who had joined before it gets a free week from here, and older posts give no time. */
export const BEGAN = +new Date("2026-12-21T00:00:00+05:30");
/** Institute holidays, in India time. Nothing locks during one, and everybody gets a fresh 56 hours when it ends. */
export const HOLIDAYS: [from: string, to: string][] = [];
const holidays = () => HOLIDAYS.map(([a, b]) => [+new Date(`${a}T00:00:00+05:30`), +new Date(`${b}T00:00:00+05:30`) + DAY] as const);

/** When the free week of someone who joined at this moment is over. */
export const freeUntil = (joined: number) => Math.max(joined, BEGAN) + 7 * DAY;
/** Nobody is locked in the middle of their day: time that runs out after 6 in the morning lasts until midnight. */
export function lockAt(raw: number) {
  if (new Date(raw + 5.5 * HOUR).getUTCHours() < 6) return raw;
  return +new Date(`${dayKey(new Date(raw))}T00:00:00+05:30`) + DAY;
}

export type Standing = "free" | "open" | "ending" | "locked" | "excused";
export interface Unlock {
  open: boolean; state: Standing;
  /** When the next post is due: it locks then. 0 while excused, and for someone whose posting is paused. */
  until: number;
  /** When this was worked out, so a copy kept in a browser knows its age. */
  at: number;
  /** Locked, and in no class yet, so they can't post to open it. */
  noClass?: true;
}
/**
 * When the next post is due, from the times of somebody's counted posts, in any order. `from` is time they have without
 * posting, such as the free first week. With neither, it is 0.
 */
export function dueFrom(posts: number[], from = 0) {
  return [...posts].sort((a, b) => a - b).reduce((due, t) => Math.max(due, Math.min(Math.max(due, t) + CREDIT, t + BANK)), from);
}
/** Works it out from the times of this person's counted posts. `tried` is when a good post last couldn't be checked. Pure, so the same answer comes out anywhere. */
export function unlockFrom(posts: number[], now: Date, joined: number, excused = false, tried = 0): Unlock {
  const t0 = +now, at = t0;
  const holiday = holidays().find(([a, b]) => a <= t0 && t0 < b);
  if (excused || holiday) return { open: true, state: "excused", until: 0, at };
  const free = freeUntil(joined);
  let from = free;
  for (const [, end] of holidays()) if (end <= t0) from = Math.max(from, end + CREDIT);
  let raw = dueFrom(posts.filter((t) => t <= t0), from);
  if (tried && tried <= t0) raw = Math.max(raw, tried + GRACE);
  const until = lockAt(raw), open = t0 < until;
  const state: Standing = !open ? "locked" : until - t0 < DAY ? "ending" : t0 < free && raw === free ? "free" : "open";
  return { open, state, until, at };
}

/** "tonight", "tomorrow night", "Friday night", or a time when it isn't midnight. */
export function untilLabel(until: number, now = Date.now()) {
  if ((until + 5.5 * HOUR) % DAY !== 0) return `${fmtDay(until)}, ${fmtTimeShort(until)}`;
  const last = until - DAY, days = Math.round((+new Date(`${dayKey(new Date(last))}T00:00:00+05:30`) - +new Date(`${dayKey(new Date(now))}T00:00:00+05:30`)) / DAY);
  if (days <= 0) return "tonight";
  if (days === 1) return "tomorrow night";
  if (days < 7) return `${new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" }).format(last)} night`;
  return `${fmtDay(last)} night`;
}

/* ---- Which posts count ---- */
const URL_RE = /https?:\/\/\S+/g;
/** Letters only, with runs like "soooo" squeezed to one letter, so stretching words doesn't add up. */
const lettersOf = (s: string) => (s.replace(URL_RE, " ").replace(/(.)\1{2,}/gu, "$1").match(/[\p{L}\p{M}]/gu) ?? []).length;
const wordsOf = (s: string) => s.replace(URL_RE, " ").toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 2 && w.length <= 25 && /[\p{L}]/u.test(w));
/** A Latin word of four or more letters without a vowel is almost always keys pressed at random. */
const junk = (w: string) => /^[a-z]{4,}$/.test(w) && !/[aeiouy]/.test(w);
export type Quality = { ok: true } | { ok: false; why: string };
/** Whether a post is worth time, read the same way in the composer and on the server. Any approved photo, video, or real code post counts; text-only posts need at least eight real words (or a shared link). */
export function quality(p: { text: string; code: string; image: unknown }): Quality {
  const words = wordsOf(p.text), letters = lettersOf(p.text), hasMedia = Boolean(p.image), hasCode = p.code.trim().length >= 20, hasLink = URL_RE.test(p.text);
  URL_RE.lastIndex = 0;
  if (words.length >= 4 && words.filter(junk).length / words.length > 0.3) return { ok: false, why: "Some of this doesn't look like real words." };
  if (words.length >= 8 && new Set(words).size / words.length < 0.5) return { ok: false, why: "It repeats the same words a lot." };
  if (hasMedia || hasCode || hasLink) return { ok: true };
  if (words.length >= 8 && letters >= 40) return { ok: true };
  return { ok: false, why: "Write a little more (a couple of sentences), or attach a photo, video, code, or link." };
}
/** The words of a post, cleaned, for spotting the same post twice. */
export const normalized = (text: string, code = "") => [...wordsOf(text), ...wordsOf(code)].join(" ");
/** How alike two cleaned posts are, from 0 to 1, by the pairs of words they share. */
export function likeness(a: string, b: string) {
  const pairs = (s: string) => { const w = s.split(" ").filter(Boolean); return new Set(w.length < 3 ? w : w.slice(1).map((x, i) => `${w[i]} ${x}`)); };
  const x = pairs(a), y = pairs(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const p of x) if (y.has(p)) both++;
  return both / (x.size + y.size - both);
}
export const SAME = 0.8;

/* ---- What is locked ---- */
/** What a locked tool is called, by its address. Classes, live class, exams, results, the community, messages, the timetable and settings are never here. */
export const LOCKED: [href: string, name: string][] = [
  ["/labs", "Labs"], ["/problems", "Practice"], ["/data-lab", "Data labs"], ["/career", "Career"], ["/notes", "Notes"], ["/practice", "Practice"], ["/design", "Design practice"], ["/javascript", "JavaScript practice"], ["/react", "React practice"], ["/leaderboard", "Leaderboard"],
  ["/learn", "Courses"], ["/course", "Courses"], ["/roadmap", "Roadmap"], ["/projects", "Project ideas"], ["/communication", "Communication"],
];
export const lockedName = (path: string) => LOCKED.find(([href]) => path === href || path.startsWith(`${href}/`))?.[1] ?? null;
export const RULE = "Every good post is worth 56 hours, and posts add up: two give 112 hours, three give a full week. That is the most you can save. Share a couple of sentences, a photo, a video, code, or a helpful link.";
/** What one post now would give somebody who is locked out. */
export const offerAt = (now: number) => `Post once and it opens right away. Your next post is then due by ${untilLabel(lockAt(dueFrom([now])), now)}.`;
/** Shown in place of the joke to someone who can't post, so nobody is asked for what they can't do. */
export const PAUSED = "A teacher has paused your posting. Talk to them, and once you can post again this opens too.";
/** The same for a student who is in no class yet. */
export const NO_CLASS = ["🎒", "Your class comes first", "Join a class with the code from your teacher. Then one post in the community opens this again."] as const;
export const JOKES = [
  ["🙈", "{tool} is hiding from you", "It says you only visit when you need something. Post in the community and it will come out."],
  ["🔑", "Oops, the key is in the community", "One post opens the door. A doubt, a tiny win, even your weirdest bug will do."],
  ["🥺", "{tool} misses your posts", "It isn’t angry. It’s just disappointed. Share one thing you learnt and all is forgiven."],
  ["🍵", "Chai break! {tool} is on strike", "Its demand is simple: one post from you. No negotiations, biscuits accepted."],
  ["🦥", "Even the sloth has posted already", "Don’t lose to a sloth. Share a photo, some code or a doubt, and {tool} opens right up."],
  ["👻", "Are you a ghost?", "You’re here, but the community hasn’t seen you. Post something to prove you’re human."],
] as const;
/** The message changes from day to day, and stays the same on one screen. */
export const jokeFor = (u: Unlock, tool: string) => JOKES[(Math.floor(u.at / DAY) + tool.length) % JOKES.length]!;
