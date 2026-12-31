/** Open meetings: a live class that belongs to no classroom, behind a link that never changes. Pure, so it can be tested without a database. */

/** No letter that is read as another one: no i, l or o. */
const LETTERS = "abcdefghjkmnpqrstuvwxyz", PARTS = [3, 4, 3];
export const CODE = /^[a-hjkmnp-z]{3}-[a-hjkmnp-z]{4}-[a-hjkmnp-z]{3}$/;
/** "abc-defg-hjk": short enough to read out, and far too many of them to guess one. */
export function newCode(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  // A byte past the last full round would make the first letters come up more often, so it is thrown away.
  const most = 256 - (256 % LETTERS.length); let out = "";
  while (out.length < 10) for (const b of random(16)) if (b < most && out.length < 10) out += LETTERS[b % LETTERS.length];
  let at = 0; return PARTS.map((n) => out.slice(at, (at += n))).join("-");
}
/** Typed by hand, it may come in capitals, with spaces or without its lines. */
export function readCode(raw: string) {
  const s = raw.toLowerCase().replace(/[^a-z]/g, ""), code = `${s.slice(0, 3)}-${s.slice(3, 7)}-${s.slice(7)}`;
  return CODE.test(code) ? code : null;
}
export const meetPath = (code: string) => `/meet/${code}`;

/** The name a guest types. Any language, and no sign that could pass for something else. */
export const NAME_MOST = 40;
export function guestName(raw: string) {
  const name = raw.normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}\u200c\u200d .'’-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, NAME_MOST).trim();
  return (name.match(/\p{L}/gu)?.length ?? 0) >= 2 ? name : null;
}

export interface MeetingView {
  id: string; code: string; title: string; url: string; teacherId: string; teacher: string;
  /** ISO, or null when it can be started at any time. */ at: string | null; large: boolean; live: boolean;
  /** When it was last held. */ last: string | null; /** This person may start, change and delete it. */ mine: boolean;
}
/** What goes out with the link on WhatsApp. */
export const meetingWords = (m: Pick<MeetingView, "title" | "url">, when: string) => `${m.title}\n${when ? `${when}\n` : ""}\nJoin here, no account needed:\n${m.url}`;
