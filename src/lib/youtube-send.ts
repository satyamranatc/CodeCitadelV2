/**
 * Sends one large file to YouTube, through everything that can happen on the way. It only decides what to do next. Asking YouTube, waiting
 * and remembering are given to it, so all of it can be tried out without YouTube (tests/youtube-send.test.ts).
 *
 * YouTube gives an address for each file and keeps what has arrived. So after any doubt the one question is "how much do you have?", and
 * it goes on from there. Nothing is ever sent from the beginning unless YouTube has forgotten the address.
 */
/** Why it stopped and can't go on by itself. */
export type Halted = "quota" | "key" | "signin" | "setup" | "class" | "size" | "file" | "refused" | "lost";
export class Halt extends Error { override name = "Halt"; constructor(readonly why: Halted, message: string) { super(message); } }
/** What YouTube answered. `range` says how much it has. */
export interface Answer { status: number; range?: string | null; id?: string | undefined; reason?: string | undefined }
export interface Road {
  /** Asks our server for a new address. It throws a `Halt` when asking again is no use, and anything else when it may be. */
  start: () => Promise<string>;
  put: (url: string, from: number, to: number) => Promise<Answer>;
  /** "How much do you have?" */
  ask: (url: string) => Promise<Answer>;
  /** Remembers the address, so that it goes on after the page was closed. */
  keep: (url: string | undefined) => Promise<unknown>;
  /** Waits until there is internet and nothing more important needs it. */
  clear: () => Promise<void>;
  sleep: (ms: number) => Promise<void>;
  tell: (news: { sent: number; /** It didn't work, and it tries again by itself. */ waiting: boolean }) => void;
  now: () => number;
}
/** YouTube takes pieces of any multiple of this. */
export const STEP = 256 * 1024;
const LEAST = 4 * STEP, FIRST = 32 * STEP, MOST = 256 * STEP;
/** A piece should take a few seconds. Small ones waste time between them on a fast line, and large ones lose more when a slow line breaks. */
export function nextSize(size: number, ms: number) {
  if (ms < 4000) return Math.min(MOST, size * 2);
  return ms > 25_000 ? Math.max(LEAST, Math.floor(size / 2 / STEP) * STEP) : size;
}
const WAITS = [2000, 4000, 8000, 15_000, 30_000, 60_000];
export const waitFor = (fails: number) => WAITS[Math.min(Math.max(fails, 1), WAITS.length) - 1]!;
/** How many bytes YouTube says it has, or null when it doesn't say. */
export function has(range: string | null | undefined): number | null { const m = range?.match(/bytes=0-(\d+)/i), last = m ? Number(m[1]) : NaN; return Number.isSafeInteger(last) ? last + 1 : null; }
const LIMIT = ["quotaExceeded", "uploadLimitExceeded", "rateLimitExceeded", "dailyLimitExceeded"];

/** Gives the video's id on YouTube. It ends early only with a `Halt`, or when it is told to stop. */
export async function sendVideo(total: number, was: string | undefined, road: Road): Promise<string> {
  let url = was, sent = 0, sure = false, size = FIRST, fails = 0, refusals = 0, begun = 0, best = -1;
  const forget = async () => { url = undefined; sure = false; sent = 0; best = -1; if (++begun > 3) throw new Halt("lost", "YouTube lost the upload several times. Try again in an hour."); await road.keep(undefined); };
  const done = (a: Answer) => { if (a.id) return a.id; throw new Halt("lost", "YouTube has the video but didn’t say its address. Look for it in YouTube Studio before you upload it again."); };
  for (;;) {
    await road.clear();
    try {
      if (!url) { const next = await road.start(); await road.keep(next); url = next; sent = 0; sure = true; }
      const asking = !sure, to = Math.min(sent + size, total), began = road.now(), a: Answer = asking ? await road.ask(url) : await road.put(url, sent, to);
      if (a.status === 200 || a.status === 201) return done(a);
      if (a.status === 308) {
        const there = has(a.range);
        // Without a word about how much it has, a piece that was taken counts, and to a question it means nothing yet.
        const next = Math.min(there ?? (asking ? 0 : to), total);
        if (!asking) { if (next <= sent) throw new Error("nothing arrived"); size = nextSize(size, road.now() - began); }
        // It has everything but isn't done. Asked again in a moment, it gives the id.
        if (next >= total) { sent = total; sure = false; throw new Error("not done yet"); }
        sent = next; sure = true; road.tell({ sent, waiting: false });
        // Only more bytes at YouTube are progress. An answer alone isn't: a line may let questions through and stop every large piece.
        if (sent > best) { if (best >= 0 || !asking) fails = refusals = 0; best = sent; }
        continue;
      }
      if (a.status === 404 || a.status === 410) { await forget(); continue; }
      if (LIMIT.includes(a.reason ?? "")) { await road.keep(undefined).catch(() => {}); throw new Halt("quota", "YouTube’s limit for today is reached."); }
      if (a.status === 401) { await forget(); continue; }
      // 429 and everything from 500 up are YouTube's own trouble. Any other no may come from a count that is out of step, so it is asked first.
      if (a.status !== 429 && a.status < 500 && ++refusals > 2) throw new Halt("refused", `YouTube didn’t take the file (${a.reason || a.status}).`);
      throw new Error(`HTTP ${a.status}`);
    } catch (e) {
      if (e instanceof Halt || (e as Error)?.name === "AbortError") throw e;
      fails++; sure = false; size = Math.max(LEAST, Math.floor(size / 2 / STEP) * STEP); road.tell({ sent, waiting: true });
      await road.sleep(waitFor(fails));
    }
  }
}
