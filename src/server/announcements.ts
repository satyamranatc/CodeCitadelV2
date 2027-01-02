import "server-only";
import { createHash } from "node:crypto";
import { send } from "@vercel/queue";
import { Types } from "mongoose";
import { after } from "next/server";
import { UserError } from "@/lib/action";
import { isUrgent, MOST_PLANNED, type NewsKind, withKind } from "@/lib/announcement";
import { dayKey } from "@/lib/format";
import { fault } from "@/lib/log";
import { Announcement, Batch, ClassFile, PlannedPost, User } from "@/lib/models";
import { callsAethria, type Mention } from "@/lib/mentions";
import type { PostFile } from "@/lib/post-files";
import type { AnnouncementDoc, BatchDoc, Id, LinkItem, PlannedPostDoc } from "@/lib/types";
import { aethriaInClass } from "./aethria";
import { callClass } from "./calls";
import { dropFilesOf } from "./class-files";
import { mailUrgent } from "./email-notify";
import { push } from "./push";
import { tellClass } from "./telegram";

/**
 * Every class announcement goes out through here, now or at the time a teacher chose. One that waits stands in a collection of its
 * own, so no page, no phone app and not the original site can show it early. When it goes out it keeps its id, and an id can be on
 * the stream only once, so it can't be posted twice, however many try at the same moment.
 */
export interface Draft { kind?: NewsKind; message: string; mentions?: Mention[]; files: PostFile[]; links: LinkItem[]; /** What Telegram says, when the files have no words of their own there. */ told?: string }
type Class = Pick<BatchDoc, "_id" | "name" | "students">;
export const TOPIC = "announcements";
const DAY = 86_400_000, STUCK = 2 * 60_000, TOO_LATE = 6 * 3600_000;
const isTwin = (e: unknown) => (e as { code?: number } | null)?.code === 11000;

/** Puts it on the stream. False when it stands there already. */
async function put(_id: Id | string, batch: Id, by: Id | string, d: Draft) {
  try {
    // The original site requires a title, so the first line doubles as one there.
    await Announcement.create({ _id, title: d.message.split("\n")[0]!.slice(0, 120), message: d.message, batchId: batch, createdBy: by, targetRole: "student", ...(d.kind && { kind: d.kind }), ...(d.mentions?.length && { mentions: d.mentions }), ...(d.files.length && { files: d.files }), ...(d.links.length && { links: d.links }) } as object);
    return true;
  } catch (e) { if (isTwin(e)) return false; throw e; }
}
/** A teacher who names Aethria gets her answer right under the announcement, where the whole class reads it. */
function callHer(batch: Class, by: { id: string; name: string }, id: Id | string, d: Draft) { if (callsAethria(d.message)) after(() => aethriaInClass({ batch, parent: String(id), from: by, text: d.message })); }
/** Tells the students of this class and nobody else, each way its type goes out. Gives back what the teacher should know about the calls, if anything. */
async function tell(batch: Class, teacher: string, id: Id | string, d: Draft) {
  // A class that moves or is off can't wait. The other two wait on CodeCitadel, and in the browsers that asked for them.
  const now = isUrgent(d.kind);
  push(batch.students, { title: withKind(batch.name, d.kind), body: d.message, href: `/classes/${String(batch._id)}`, channel: "reminders", tag: `news:${String(id)}`, card: true, ...(d.kind && !now && { browserOnly: true }) });
  if (isUrgent(d.kind)) { mailUrgent(batch, teacher, d.message, d.kind); tellClass(batch, teacher, d.told ?? d.message, d.kind); }
  // The one recording there is says that classes are off today, so nothing else may ring.
  return d.kind === "off" ? callClass(batch) : "";
}
const keep = (batch: Id, files: PostFile[]) => files.length > 0 && ClassFile.updateMany({ _id: { $in: files.map((f) => f.id) } }, { $set: { posted: true }, $addToSet: { classes: batch } });

/** The id of the same announcement in one more class. Always the same one, so pressing Post again doesn't post it there twice. */
export const keyIn = (key: string, batch: Id) => createHash("sha256").update(`${key}:${String(batch)}`).digest("hex").slice(0, 24);

/** True when this very draft went through before: the answer got lost on the way, and the teacher pressed Post again. */
export async function wentThrough(key: string, batch: Id, by: string) {
  const [a, p] = await Promise.all([Announcement.findById(key).select("batchId createdBy").lean<AnnouncementDoc>(), PlannedPost.findById(key).select("batch by").lean<PlannedPostDoc>()]);
  if (!a && !p) return false;
  if ((a && String(a.batchId) === String(batch) && String(a.createdBy) === by) || (p && String(p.batch) === String(batch) && String(p.by) === by)) return true;
  throw new UserError("That didn't work. Reload the page and try again.");
}
export async function postNow(batch: Class, by: { id: string; name: string }, d: Draft, key?: string) {
  const id = key ?? String(new Types.ObjectId());
  if (!(await put(id, batch._id, by.id, d))) return "";
  await keep(batch._id, d.files); callHer(batch, by, id, d);
  return tell(batch, by.name, id, d);
}

/* ---- Later ---- */
/** Looked at for every class before the first one gets it, so it never waits in some of them only. */
export async function roomToWait(classes: Pick<BatchDoc, "_id" | "name">[]) {
  const waiting = await Promise.all(classes.map((b) => PlannedPost.countDocuments({ batch: b._id, status: "scheduled" }))), full = classes[waiting.findIndex((n) => n >= MOST_PLANNED)];
  if (full) throw new UserError(`${MOST_PLANNED} announcements already wait in ${full.name}. Cancel one there first.`);
}
export async function plan(batch: Class, by: { id: string }, d: Draft, at: Date, key?: string) {
  const _id = key ?? String(new Types.ObjectId());
  try { await PlannedPost.create({ _id, batch: batch._id, by: by.id, at, status: "scheduled", ...d } as object); } catch (e) { if (isTwin(e)) return; throw e; }
  await keep(batch._id, d.files);
  after(() => wake(_id, at));
}
/** Asks Vercel to come back when it is time. A message can wait a week at most, so a longer wait is made of several. */
export async function wake(id: string, at: Date) {
  // On your own computer there is no queue. Pages that are open do it there, see `sweep`.
  if (!process.env.VERCEL) return;
  const seconds = Math.min(6 * 86_400, Math.max(0, Math.ceil((+at - Date.now()) / 1000)));
  try { await send(TOPIC, { id }, { delaySeconds: seconds, retentionSeconds: seconds + 86_400 }); } catch (e) { await fault("announcement queue", e); }
}
/** What the queue runs. It may come early, twice, or for one that was cancelled. */
export async function woken(id: string) {
  const p = await PlannedPost.findOne({ _id: id, status: { $in: ["scheduled", "sending"] } }).select("at").lean<PlannedPostDoc>();
  if (!p) return;
  if (+new Date(p.at) > Date.now()) return wake(id, new Date(p.at));
  // Somebody else is sending it, or broke off. Asking to be tried again finds out which.
  if (!(await deliver(id)) && (await PlannedPost.exists({ _id: id, status: { $in: ["scheduled", "sending"] } }))) throw new Error("It is still on its way.");
}
/** Sends one whose time has come. Only one of those who try gets it, and one that broke off halfway is taken up again after two minutes. */
export async function deliver(id: Id | string) {
  const now = new Date(), claim = { status: "sending", claimedAt: now } as const;
  const p = await PlannedPost.findOneAndUpdate({ _id: id, at: { $lte: now }, $or: [{ status: "scheduled" }, { status: "sending", claimedAt: { $lt: new Date(+now - STUCK) } }] }, { $set: claim }, { returnDocument: "after" }).lean<PlannedPostDoc>();
  if (!p) return false;
  const [batch, teacher] = await Promise.all([Batch.findById(p.batch).select("name students archivedAt").lean<BatchDoc>(), User.findById(p.by).select("name").lean<{ name: string }>()]);
  // "Today's class is off" is wrong a day later, so what is far too late isn't sent any more. The teacher sees why.
  const why = !batch ? "The class was deleted." : batch.archivedAt ? "The class was archived before it was time." : isUrgent(p.kind) && +now - +new Date(p.at) > TOO_LATE ? "It couldn't be sent in time." : "";
  if (why || !batch) { await PlannedPost.updateOne({ _id: p._id, ...claim }, { $set: { status: "cancelled", cancelledAt: new Date(), why }, $unset: { claimedAt: 1 } }); await dropFilesOf(p); return false; }
  const d: Draft = { kind: p.kind, message: p.message, mentions: p.mentions, files: p.files ?? [], links: p.links ?? [], told: p.told };
  await put(p._id, p.batch, p.by, d);
  const mine = await PlannedPost.findOneAndUpdate({ _id: p._id, ...claim }, { $set: { status: "published", publishedAt: new Date() }, $unset: { claimedAt: 1 } }).lean();
  // The class is read just now, so it reaches who is in it today and not who was in it when it was written.
  if (mine) { const name = teacher?.name ?? "Your teacher"; callHer(batch, { id: String(p.by), name }, p._id, d);
    // Nobody was looking when it went out, so what became of the calls stands beside it in the teacher's list.
    const calls = await tell(batch, name, p._id, d); if (calls) await PlannedPost.updateOne({ _id: p._id }, { $set: { why: calls } }).catch((e) => fault("announcement", e));
  }
  return Boolean(mine);
}
export async function deliverDue() {
  const due = await PlannedPost.find({ status: { $in: ["scheduled", "sending"] }, at: { $lte: new Date() } }).select("_id").sort({ at: 1 }).limit(20).lean<PlannedPostDoc[]>();
  let sent = 0;
  for (const p of due) if (await deliver(p._id).catch(async (e) => { await fault("announcement", e); return false; })) sent++;
  return sent;
}
let looked = 0;
/** The net under the queue: while anybody has CodeCitadel open, nothing that is due stays behind for long. One small read, at most every 20 seconds. */
export function sweep() {
  if (Date.now() - looked < 20_000) return;
  looked = Date.now();
  after(() => deliverDue().catch((e) => console.warn("[announcements]", e instanceof Error ? e.message : e)));
}
export async function cancelPlan(batch: Id, id: string) {
  const p = await PlannedPost.findOneAndUpdate({ _id: id, batch, status: "scheduled" }, { $set: { status: "cancelled", cancelledAt: new Date() } }).lean<PlannedPostDoc>();
  if (!p) throw new UserError("It's too late to cancel this one. Reload the page to see where it stands.");
  after(() => dropFilesOf(p));
}
export async function sendPlanNow(batch: Id, id: string) {
  const p = await PlannedPost.findOneAndUpdate({ _id: id, batch, status: "scheduled" }, { $set: { at: new Date() } }).lean<PlannedPostDoc>();
  if (!p || !(await deliver(id))) throw new UserError("This one went out or was cancelled already. Reload the page.");
  return (await PlannedPost.findById(id).select("why").lean<PlannedPostDoc>())?.why ?? "";
}
export interface PlanView { id: string; status: "scheduled" | "published" | "cancelled"; kind?: NewsKind; message: string; at: string; attached: number; today: boolean; why?: string }
/** For the teacher: what waits, soonest first, then what went out or was cancelled in the last two weeks. */
export async function plansOf(batch: Id | string): Promise<PlanView[]> {
  const all = await PlannedPost.find({ batch, $or: [{ status: { $in: ["scheduled", "sending"] } }, { updatedAt: { $gt: new Date(Date.now() - 14 * DAY) } }] }).sort({ at: 1 }).limit(100).lean<PlannedPostDoc[]>(), today = dayKey(new Date());
  const view = all.map((p): PlanView => { const status = p.status === "sending" ? "scheduled" : p.status, at = new Date(status === "published" ? p.publishedAt! : status === "cancelled" ? p.cancelledAt! : p.at); return { id: String(p._id), status, kind: p.kind, message: p.message.slice(0, 300), at: at.toISOString(), attached: (p.files?.length ?? 0) + (p.links?.length ?? 0), today: dayKey(at) === today, ...(p.why && { why: p.why }) }; });
  return [...view.filter((v) => v.status === "scheduled"), ...view.filter((v) => v.status !== "scheduled").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10)];
}
