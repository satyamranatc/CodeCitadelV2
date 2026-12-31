import "server-only";
import { headers } from "next/headers";
import { SlowDown } from "./action";
import { dayKey } from "./format";
import { RateLimit } from "./models";

const count = async (_id: string, expiresAt: Date, by = 1) => (await RateLimit.findOneAndUpdate({ _id }, { $inc: { count: by }, $setOnInsert: { expiresAt } }, { upsert: true, returnDocument: "after" }).lean())?.count ?? 0;

/** Fixed-window limiter stored in Mongo, because serverless instances don't share memory. */
export async function rateLimit(name: string, key: string, max: number, windowSec: number) {
  const slot = Math.floor(Date.now() / (windowSec * 1000));
  if ((await count(`${name}:${key}:${slot}`, new Date((slot + 2) * windowSec * 1000))) > max) throw new SlowDown("Too many tries in a short time. Wait a few minutes and try again.", Math.ceil((slot + 1) * windowSec - Date.now() / 1000));
}

/** At most this many in one day, from midnight to midnight in India. `say` is what the person reads once it is used up, and `by` is how many this one counts for. */
export async function dayLimit(name: string, key: string, max: number, say: string, by = 1) {
  const day = dayKey(new Date()), end = +new Date(`${day}T00:00:00+05:30`) + 86_400_000, _id = `${name}:${key}:${day}`, until = new Date(end + 3_600_000);
  if ((await count(_id, until, by)) <= max) return;
  await count(_id, until, -by); // what is refused isn't used
  throw new SlowDown(say, Math.ceil((end - Date.now()) / 1000));
}

/**
 * Everything one person asks the AI for in a day counts together, so nobody can use up what is there for all. An interview counts for
 * each of its questions when it starts, so it never stops halfway. Marking and checking posts don't count here, they have their own limits below.
 */
export const AI_A_DAY = 80;
export const aiDay = (user: string, by = 1) => dayLimit("ai-day", user, AI_A_DAY, "You’ve asked the AI a lot today, so it rests for you until tomorrow. Everything else still works.", by);

/**
 * What the AI marks for one student in a day. Handing in always works, whatever these say: only the AI's part waits. They are
 * made for two Groq keys, which together give twice as many answers a day. With one key only, halve them.
 */
export const NOTEBOOK_LOOKS = 5, NOTEBOOK_LOOKS_A_DAY = 20, QUIZ_MARKS_A_DAY = 40, REPORTS_A_DAY = 40, LIVE_MARKS_A_DAY = 40;
/** For everybody in one meeting together: a guest who comes back under another name counts as somebody new. */
export const MEETING_MARKS_A_DAY = 200;

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
