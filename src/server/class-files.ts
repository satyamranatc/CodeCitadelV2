import "server-only";
import { UserError } from "@/lib/action";
import { cloudPhotos, dropFile, dropPhoto, putFile, putPhoto } from "@/lib/cloud-photos";
import { Announcement, ClassFile, PlannedPost } from "@/lib/models";
import { FILE_MAX, FILE_MB, isOffice, isWritten, type PostFile } from "@/lib/post-files";
import type { AnnouncementDoc, ClassFileDoc, Id } from "@/lib/types";

/** Without Cloudinary the files stand in the small free database, so they may not fill it. */
const MOST_KEPT = 60, DAY = 86_400_000;
/** Plain words: they read as UTF-8 and hold none of the bytes only programs have. */
const isText = (b: Buffer) => { if (b.some((x) => x < 9)) return false; try { new TextDecoder("utf-8", { fatal: true }).decode(b); return true; } catch { return false; } };
const starts = (b: Buffer, ...bytes: number[]) => bytes.every((x, i) => b[i] === x);

/** Keeps one file for a class. It is on no announcement yet: posting does that. */
export async function keepClassFile(batch: Id, owner: string, data: Buffer, about: { name: string; width: number; height: number }) {
  if (data.length > FILE_MAX) throw new UserError(`That file is bigger than ${FILE_MB} MB. Put it on Google Drive and paste its link here.`);
  // What a file is comes from its bytes, never from its name alone. The rest must be what its name says, and is only ever saved, not opened.
  const kind = starts(data, 0xff, 0xd8, 0xff) ? "photo" : starts(data, 0x25, 0x50, 0x44, 0x46, 0x2d) ? "pdf" : (isOffice(about.name) && starts(data, 0x50, 0x4b, 0x03, 0x04)) || (isWritten(about.name) && data.length > 0 && isText(data)) ? "doc" : null;
  if (!kind || (kind !== "doc" && data.length < 100)) throw new UserError("Only photos, PDFs, Word, PowerPoint and Excel files, and code or text files can be shared here.");
  if (!cloudPhotos() && (await ClassFile.countDocuments({ cloud: { $ne: true } })) >= MOST_KEPT) throw new UserError("There's no space left for files. Paste a link instead, and tell the office.");
  const clean = about.name.replace(/[\p{Cc}/\\]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120), name = clean || (kind === "pdf" ? "Notes.pdf" : "Photo");
  const made = new ClassFile(), id = String(made._id);
  // If Cloudinary is down, the file is kept here instead.
  const cloud = cloudPhotos() && (await (kind === "photo" ? putPhoto : putFile)(id, data).then(() => true, (err: Error) => { console.warn("[class file]", err.message); return false; }));
  await ClassFile.create({ _id: made._id, batch, owner, kind, name, bytes: data.length, cloud, posted: false, ...(kind === "photo" && { width: about.width, height: about.height }), ...(!cloud && { data }) } as object);
  return { id, kind, name, bytes: data.length };
}
/** The files as they stand on an announcement. Only this teacher's own, still waiting, in this class. With `again` they may be posted already: some classes got it, and the rest still have to. */
export async function filesToPost(batch: Id, owner: string, asked: { id: string; title?: string }[], again = false): Promise<PostFile[]> {
  if (!asked.length) return [];
  const ids = asked.map((a) => a.id);
  const rows = new Map((await ClassFile.find({ _id: { $in: ids }, batch, owner, ...(!again && { posted: false }) }).select("-data").lean<ClassFileDoc[]>()).map((f) => [String(f._id), f]));
  return asked.map(({ id, title }) => { const f = rows.get(id); if (!f) throw new UserError("One of the files didn't arrive. Remove it and add it again."); return { id, kind: f.kind, name: f.name, ...(title && { title }), bytes: f.bytes, ...(f.width && f.height && { width: f.width, height: f.height }) }; });
}
async function forget(rows: Pick<ClassFileDoc, "_id" | "kind" | "cloud">[]) {
  await Promise.all(rows.map(async (f) => {
    try { if (f.cloud) await (f.kind === "photo" ? dropPhoto : dropFile)(String(f._id)); await ClassFile.deleteOne({ _id: f._id }); }
    // The row stays, so the next clean up tries again.
    catch (err) { await ClassFile.updateOne({ _id: f._id }, { $set: { posted: false } }); console.warn("[class file]", err instanceof Error ? err.message : err); }
  }));
}
/** For one that is gone from its class. A file stays while the same announcement is still up, or still waiting, in another class. */
export async function dropFilesOf(post: Pick<AnnouncementDoc, "files"> | null) {
  if (!post?.files?.length) return;
  const ids = post.files.map((f) => f.id), here = { "files.id": { $in: ids } };
  const used = new Set((await Promise.all([Announcement.distinct("files.id", here), PlannedPost.distinct("files.id", { ...here, status: { $in: ["scheduled", "sending"] } })])).flat().map(String));
  await forget(await ClassFile.find({ _id: { $in: ids.filter((i) => !used.has(i)) } }).select("kind cloud").lean<ClassFileDoc[]>());
}
/** Files added to an announcement that was never posted. */
export const dropForgotten = async () => forget(await ClassFile.find({ posted: false, createdAt: { $lt: new Date(Date.now() - DAY) } }).select("kind cloud").limit(20).lean<ClassFileDoc[]>());
