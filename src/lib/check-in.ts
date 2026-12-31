/** When Aethria looks in on a student during a live class. The drawing and the movement are in live-check-in.tsx. */

const MINUTE = 60_000;
/** At most this many times in one class, however long it runs. */
export const MOST_CHECKS = 2;
/** Kept in this browser only, for the class that is live now. `last` is when they joined, then the latest visit. */
export interface Checks { session: string; last: number; count: number }
/** Another session is another class, so it starts again. */
export const checksOf = (was: Partial<Checks> | null, session: string, now: number): Checks =>
  was?.session === session && Number.isFinite(was.last) && Number.isFinite(was.count) ? { session, last: Math.min(was.last!, now), count: was.count! } : { session, last: now, count: 0 };
export const checked = (c: Checks, now: number): Checks => ({ ...c, last: now, count: c.count + 1 });
/** How long until the next visit: 20 to 25 minutes after the one before, or null for no more. `luck` is from 0 to 1. Someone who has just come back gets a minute to settle. */
export const nextCheck = (c: Checks, now: number, luck: number): number | null =>
  c.count >= MOST_CHECKS ? null : Math.max(MINUTE, c.last + (20 + luck * 5) * MINUTE - now);

/** What it asks on each visit, what it says to an answer, and what it says when nobody answers. Never a telling-off: many who don't answer are listening. */
export const ASKS = ["Hey, are you listening?", "Psst, it's me again. Still with us?"] as const;
export const HEARD = ["Yay! Okay, back to class.", "Knew it. Carry on, champion."] as const;
export const UNHEARD = ["Shh, somebody is concentrating. Bye!", "I'll take that as a yes. Bye!"] as const;

/** What she says when the teacher has called a student three times. */
export const CALLED = "Hey! Your name is being called.";
/** Everything she says out loud in a class. */
export const SPOKEN = [...ASKS, CALLED];

/**
 * Only the question is said out loud: the teacher is speaking too, so one short line is enough. Each recording is named after
 * its words, so words that change have no recording until somebody makes one: npm run voice:record
 */
export const voiceOf = (line: string) => `/voice/${line.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.mp3`;
/** Which of the browser's voices is most like hers: a woman from India, else a woman. On a Mac or an iPhone the only Indian English voice is often a man's. */
export const herVoice = <V extends { name: string; lang: string }>(all: V[]): V | undefined =>
  all.find((v) => /^en[-_]IN/i.test(v.lang) && !/rishi|ravi|prabhat/i.test(v.name)) ?? all.find((v) => /^en/i.test(v.lang) && /samantha|zira|female/i.test(v.name));
