import "server-only";
import { isUrgent, type NewsKind } from "@/lib/announcement";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { Announcement, Batch, Member } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AnnouncementDoc, BatchDoc, MemberDoc } from "@/lib/types";
import { inExam } from "./community";
import { facesOf, memberOf } from "./once";

export interface ClassNewsItem { id: string; classId: string; className: string; kind?: NewsKind; from: { name: string; photo?: string }; text: string }
/** What waits in someone's classes. `unread` is the number beside Classes in the menu, and `news` has a class that moved or is off first, then the newest. */
export interface ClassNews { unread: number; news: ClassNewsItem[] }

/** Older ones are no news any more. It also means nobody who comes back after a month finds a wall of numbers. */
const WEEK = 7 * 86_400_000, KEPT = 20_000;
/** Everyone in the same classes shares one read, since every open page asks now and then. A live class says so by itself. */
const latest = (ids: string[]) => cached(`class-news:${ids.join()}`, KEPT, async () => (await Announcement.find({ batchId: { $in: ids }, liveMeta: null, createdAt: { $gt: new Date(Date.now() - WEEK) } }).select("message batchId createdBy kind createdAt").sort({ createdAt: -1 }).limit(50).lean<AnnouncementDoc[]>()).map((a) => ({ ...a, message: a.message.slice(0, 200) })));
export const classesNow = (user: string) => cached(`my-classes:${user}`, 60_000, () => Batch.find({ students: user, archivedAt: null }).select("name").sort({ _id: 1 }).lean<BatchDoc[]>().exec());

async function waiting(user: ReadyUser, whoAmI: () => Promise<MemberDoc | null>) {
  await connectDb();
  const classes = await classesNow(user.id), all = classes.length ? await latest(classes.map((c) => String(c._id))) : []; if (!all.length) return { rows: [], nameOf: new Map<string, string>() };
  const seen = (await whoAmI())?.classSeen ?? {};
  return { rows: all.filter((a) => +new Date(a.createdAt) > +new Date(seen[String(a.batchId)] ?? 0)), nameOf: new Map(classes.map((c) => [String(c._id), c.name])) };
}
/** For the menu. The page has read this person already, for the number beside Community. */
export const unreadInClasses = async (user: ReadyUser) => (await waiting(user, () => memberOf(user.id))).rows.length;
/** For an open page: how many wait, and what to slide in. Null during an exam, when nothing may pop up. */
export async function classNews(user: ReadyUser, since?: Date): Promise<ClassNews | null> {
  const { rows, nameOf } = await waiting(user, () => Member.findById(user.id).select("classSeen").lean<MemberDoc>().exec()); if (!rows.length) return { unread: 0, news: [] };
  if (await inExam(user)) return null;
  // The shared read may be a little old, so it looks back further than the last question. The page skips what it has shown.
  const fresh = rows.filter((a) => !since || +new Date(a.createdAt) > +since - 2 * KEPT).sort((a, b) => Number(isUrgent(b.kind)) - Number(isUrgent(a.kind))).slice(0, 3), faces = await facesOf(fresh.map((a) => a.createdBy));
  return { unread: rows.length, news: fresh.map((a) => { const by = faces.get(String(a.createdBy)), id = String(a.batchId); return { id: String(a._id), classId: id, className: nameOf.get(id) ?? "Your class", ...(a.kind && { kind: a.kind }), from: { name: by?.name ?? "Your teacher", ...(by?.photo && { photo: by.photo }) }, text: a.message }; }) };
}
/** True when this class has something the person hasn't read yet. */
export async function newInClass(user: string, classId: string, newest?: Date) {
  if (!newest || Date.now() - +new Date(newest) > WEEK) return false;
  const seen = (await memberOf(user))?.classSeen?.[classId];
  return !seen || +new Date(seen) < +new Date(newest);
}
