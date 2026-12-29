import "server-only";
import { UserError } from "@/lib/action";
import { chatCutoff } from "@/lib/chat-retention";
import { cloudPhotos, dropFile, getFile, putFile } from "@/lib/cloud-photos";
import { ChatMessage, ChatPhoto, ChatReport, User } from "@/lib/models";
import { roleOf } from "@/lib/admins";
import type { SentPhoto } from "@/lib/sent-photo";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { ChatPhotoDoc, ChatReportDoc, UserDoc } from "@/lib/types";
import { canModerate } from "./community";

/** Without Cloudinary they stand in the small free database, so they may not fill it. */
const MOST_KEPT = 300;

/**
 * Photos in private messages are kept apart from the community's. On Cloudinary they are locked files that only our own server can
 * open, so there is no address that would show one to somebody outside the chat.
 */
export async function keepChatPhoto(chat: string, { width, height }: SentPhoto, data: Buffer) {
  const made = new ChatPhoto(), id = String(made._id);
  // If Cloudinary is down, the photo is kept here instead.
  const cloud = cloudPhotos() && (await putFile(id, data).then(() => true, (err: Error) => { console.warn("[chat photo]", err.message); return false; }));
  if (!cloud && (await ChatPhoto.countDocuments({ cloud: { $ne: true } })) >= MOST_KEPT) throw new UserError("There's no space left for photos. Send your message without one, and tell the office.");
  await ChatPhoto.create({ _id: made._id, chat, cloud, ...(!cloud && { data }) } as object);
  return { id: made._id as ChatPhotoDoc["_id"], width, height };
}

const inReport = (id: string) => ({ $or: [{ "image.id": id }, { "before.image.id": id }] }) as object;
const inChat = (p: Pick<ChatPhotoDoc, "_id" | "chat">) => ChatMessage.exists({ chat: p.chat, "image.id": p._id, gone: { $ne: true }, createdAt: { $gt: chatCutoff() } } as object);
/** The photo's bytes for one of the two people, or for staff who were sent it in a report. Null for everyone else. */
export async function openChatPhoto(user: ReadyUser, id: string) {
  const row = await ChatPhoto.findById(id).lean<Omit<ChatPhotoDoc, "data"> & { data?: { buffer: Uint8Array<ArrayBuffer> } }>();
  if (!row) return null;
  if (!(row.chat.split(":").includes(user.id) && (await inChat(row))) && !(await maySeeReported(user, id))) return null;
  return row.cloud ? await getFile(id) : row.data ? new Uint8Array(row.data.buffer) : null;
}
async function maySeeReported(user: ReadyUser, id: string) {
  if (!isStaff(user)) return false;
  for (const r of await ChatReport.find(inReport(id)).select("author").lean<ChatReportDoc[]>()) {
    const author = await User.findById(r.author).select("role email").lean<UserDoc>();
    if (author && String(r.author) !== user.id && canModerate(user, roleOf(author) ?? "student")) return true;
  }
  return false;
}

const drop = (rows: Pick<ChatPhotoDoc, "_id" | "cloud">[]) => Promise.all(rows.map(async (p) => {
  // If Cloudinary doesn't answer the row stays, so a later clean up can try again.
  try { if (p.cloud) await dropFile(String(p._id)); await ChatPhoto.deleteOne({ _id: p._id }); } catch (err) { console.warn("[chat photo]", err instanceof Error ? err.message : err); }
}));
/** Deletes the ones nobody needs any more: taken back by the writer, and in no open report. */
export async function forgetChatPhotos(ids: unknown[]) {
  if (!ids.length) return;
  const rows = await ChatPhoto.find({ _id: { $in: ids } } as object).select("chat cloud").lean<ChatPhotoDoc[]>();
  const needed = await Promise.all(rows.map(async (p) => Boolean((await inChat(p)) || (await ChatReport.exists(inReport(String(p._id)))))));
  await drop(rows.filter((_, i) => !needed[i]));
}
/** Chat history auto-deletes after 6 hours. Expired photos go here unless held by an open report. */
export const dropOldChatPhotos = async () => {
  const old = await ChatPhoto.find({ createdAt: { $lte: chatCutoff() } }).select("cloud").limit(100).lean<ChatPhotoDoc[]>();
  if (!old.length) return;
  const removable = (await Promise.all(old.map(async (p) => ((await ChatReport.exists(inReport(String(p._id)))) ? null : p)))).filter((p): p is ChatPhotoDoc => p !== null);
  await drop(removable);
};
