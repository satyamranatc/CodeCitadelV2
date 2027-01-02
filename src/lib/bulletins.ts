import { fmtDateTime } from "./format";
import type { PostLink } from "./post-files";
import { linksIn } from "./post-files";
import type { BulletinDoc, LinkItem } from "./types";

/**
 * Announcements for every student, shown at the top of their home page for as long as the writer chose. Shared by the page and the
 * server, so both say the same. The news of one class is something else: that lives in announcement.ts.
 */
export const BULLETIN_KINDS = { news: "News", event: "Event", holiday: "Holiday", important: "Important" } as const;
export type BulletinKind = keyof typeof BULLETIN_KINDS;
export const BULLETIN_KIND_IDS = Object.keys(BULLETIN_KINDS) as [BulletinKind, ...BulletinKind[]];
export const KIND_TONE = { news: "brand", event: "gold", holiday: "gold", important: "danger" } as const;

export const MOST_PHOTOS = 4, MOST_BULLETIN_LINKS = 5, TITLE_MAX = 120, MESSAGE_MAX = 2000;
/** Ready answers to "for how long?". Any other number of days can be typed. */
export const DAY_CHOICES = [1, 3, 7, 14, 30] as const;
export const MOST_DAYS = 180, DAY = 86_400_000;

export type Phase = "live" | "planned" | "over";
/** Nothing has to run at the right minute: whether it shows is asked each time somebody looks. */
export const phaseOf = (b: { from: Date | string; until: Date | string }, now = Date.now()): Phase => (+new Date(b.until) <= now ? "over" : +new Date(b.from) > now ? "planned" : "live");
export const endOf = (from: Date | number, days: number) => new Date(+from + days * DAY);

export interface BulletinPhoto { id: string; width: number; height: number }
/** What a student gets. Who else read it stays with the staff. */
export interface BulletinView { id: string; kind: BulletinKind; title: string; message: string; links: PostLink[]; photos: BulletinPhoto[]; by: string; from: string; until: string; read: boolean }
/** The same for the people who look after it. */
export interface BulletinRow extends Omit<BulletinView, "read" | "links"> { links: LinkItem[]; reads: number; /** Whether this person may change it. */ mine: boolean; phase: Phase }

export const bulletinPhoto = (id: string, w?: 480 | 960) => `/api/announcements/photos/${id}${w ? `?w=${w}` : ""}`;
/** The named links, and after them the ones that only stand in the text. */
export function bulletinLinks(b: Pick<BulletinDoc, "links" | "message">): PostLink[] {
  const named = b.links.flatMap((l) => linksIn(l.url, 1, true).map((x) => ({ ...x, ...(l.label && { title: l.label }) }))), had = new Set(named.map((l) => l.url));
  return [...named, ...linksIn(b.message).filter((l) => !had.has(l.url))].slice(0, MOST_BULLETIN_LINKS + 2);
}
/** "Shows from 5 Jan, 9:00 am until 8 Jan, 9:00 am". */
export const windowWords = (b: { from: Date | string; until: Date | string }, now = Date.now()) => ({ live: `Shows until ${fmtDateTime(b.until)}`, planned: `Shows from ${fmtDateTime(b.from)} until ${fmtDateTime(b.until)}`, over: `Ended ${fmtDateTime(b.until)}` })[phaseOf(b, now)];
