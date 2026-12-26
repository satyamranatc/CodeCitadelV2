import { z } from "zod";

/**
 * Someone or something named with @. The text itself stays plain words, "@Asha Verma", and the links are kept beside it. So an
 * email, a phone, Telegram and the check for bad words all read it as it is, and nothing has to be cleaned out of it anywhere.
 */
export interface Mention { name: string; /** An address on this site, never another one. */ href: string }
export const WHAT = ["Person", "Course", "Notes", "Practice", "Career", "Page"] as const;
/** One line in the list that opens after an @. */
export interface Suggestion extends Mention { what: (typeof WHAT)[number]; about: string; photo?: string; ai?: true }

export const MOST_MENTIONS = 10;
export const zMentions = z.array(z.object({ name: z.string().trim().min(1).max(140), href: z.string().max(200).regex(/^\/(?![/\\])/) })).max(MOST_MENTIONS).default([]);
export const personHref = (id: string) => `/community/people/${id}`;
/** The id of the person a mention leads to, or null when it is a place. */
export const personIn = (m: Mention) => /^\/community\/people\/([a-f\d]{24})$/i.exec(m.href)?.[1] ?? null;

/** Nothing that belongs to a word may touch it, so an email address is never a mention. */
const FRONT = "(?<![\\p{L}\\p{N}_./@])", END = "(?![\\p{L}\\p{N}_])", AETHRIA = new RegExp(`${FRONT}@(aethria)${END}`, "iu");
/** Aethria was called, whether her name was picked from the list or typed. */
export const callsAethria = (text: string) => AETHRIA.test(text);
/** Her name the way it was typed. */
export const aethriaTyped = (text: string) => AETHRIA.exec(text)?.[1] ?? null;

const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const finder = (all: readonly Mention[]) => new RegExp(`${FRONT}@(${[...all].sort((a, b) => b.name.length - a.name.length).map((m) => safe(m.name)).join("|")})${END}`, "gu");
/** The words, cut wherever something is mentioned. */
export function cutAt(text: string, all: readonly Mention[] | undefined): (string | Mention)[] {
  if (!all?.length || !text.includes("@")) return [text];
  const by = new Map(all.map((m) => [m.name, m]));
  return text.split(finder(all)).map((p, i) => (i % 2 ? by.get(p)! : p)).filter((p) => p !== "");
}
/** Remembers one that was picked. Of two people with one name, the last one picked is meant. */
export const addName = (all: readonly Mention[], m: Mention): Mention[] => [...all.filter((x) => x.name !== m.name), m];
/** Which of these the text still names. Someone may pick a name and then rub it out again. */
export const namedIn = (text: string, all: readonly Mention[]): Mention[] => { const found = new Set(cutAt(text, all).flatMap((p) => (typeof p === "string" ? [] : [p.name]))); return [...new Map(all.filter((m) => found.has(m.name)).map((m) => [m.name, m])).values()].slice(0, MOST_MENTIONS); };

/** What is being typed after an @, right before the cursor. Null when that is nothing. A name has at most four words. */
export function typedAt(text: string, cursor: number, done: readonly Mention[] = []): { at: number; words: string } | null {
  const before = text.slice(0, cursor), at = before.lastIndexOf("@"), words = before.slice(at + 1);
  if (at < 0 || (at > 0 && /[\p{L}\p{N}_./@]/u.test(before[at - 1]!))) return null;
  if (words.length > 40 || /^\s|\n|\s{2}/.test(words) || words.split(" ").length > 4) return null;
  // One that was picked is finished. Typing on after it is ordinary writing.
  return done.some((m) => words === m.name || words.startsWith(`${m.name} `)) ? null : { at, words };
}
/** Puts the name in the place of what was typed, with a space behind it, and says where the cursor goes. */
export function putName(text: string, at: number, cursor: number, name: string) {
  const rest = text.slice(cursor), gap = /^[\s.,!?;:)]/.test(rest) ? "" : " ", front = `${text.slice(0, at)}@${name}${gap}`;
  return { text: front + rest, cursor: front.length + (gap ? 0 : rest.startsWith(" ") ? 1 : 0) };
}

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();
/** The ones where every typed word begins a word of the name. Names that begin like that come first, and otherwise the list keeps its order. */
export function best<T extends { name: string }>(all: readonly T[], typed: string, most: number): T[] {
  const q = plain(typed); if (!q) return all.slice(0, most);
  const words = q.split(" ");
  return all.flatMap((x) => { const n = ` ${plain(x.name)}`; return words.every((w) => n.includes(` ${w}`)) ? [{ x, rank: n.startsWith(` ${q}`) ? 0 : n.includes(` ${q}`) ? 1 : 2 }] : []; }).sort((a, b) => a.rank - b.rank).slice(0, most).map((r) => r.x);
}
