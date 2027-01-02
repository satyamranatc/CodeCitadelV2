import "server-only";
import { isValidObjectId } from "mongoose";
import { UserError } from "@/lib/action";
import { bulletinLinks, phaseOf, type BulletinPhoto as Shown, type BulletinRow, type BulletinView } from "@/lib/bulletins";
import { cloudPhotos, dropPhoto, putPhoto } from "@/lib/cloud-photos";
import { Bulletin, BulletinPhoto, User } from "@/lib/models";
import { can } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BulletinDoc, BulletinPhotoDoc } from "@/lib/types";
import { facesOf } from "./once";

/** Without Cloudinary the photos stand in the small free database, so they may not fill it. */
const MOST_KEPT = 40, PHOTO_MAX = 1_500_000, DAY = 86_400_000, MOST_ON_HOME = 8;
/** A teacher looks after what they wrote. Management and The Architect look after all of it. */
export const mayChange = (user: ReadyUser, b: Pick<BulletinDoc, "by">) => can(user, "announcements:official") || String(b.by) === user.id;
const nameOf = (faces: Awaited<ReturnType<typeof facesOf>>, b: Pick<BulletinDoc, "by">) => (b.by && faces.get(String(b.by))?.name) || "The Prime Step";

/** What stands at the top of a student's home now. Important ones first, then the newest. */
export async function bulletinsFor(user: ReadyUser): Promise<BulletinView[]> {
  const now = new Date(), rows = await Bulletin.find({ until: { $gt: now }, from: { $lte: now } }, { kind: 1, title: 1, message: 1, links: 1, photos: 1, from: 1, until: 1, by: 1, /* Only whether this student is among them. */ read: { $elemMatch: { $eq: user.id } } } as object).sort({ from: -1 }).limit(50).lean<BulletinDoc[]>();
  const faces = await facesOf(rows.flatMap((b) => b.by ?? []));
  return rows.map((b) => ({ id: String(b._id), kind: b.kind, title: b.title, message: b.message, links: bulletinLinks(b), photos: b.photos.map(shown), by: nameOf(faces, b), from: new Date(b.from).toISOString(), until: new Date(b.until).toISOString(), read: Boolean(b.read?.length) }))
    .sort((a, b) => Number(b.kind === "important") - Number(a.kind === "important")).slice(0, MOST_ON_HOME);
}
const shown = ({ id, width, height }: Shown) => ({ id, width, height });
const row = (user: ReadyUser, faces: Awaited<ReturnType<typeof facesOf>>, now: number) => (b: BulletinDoc): BulletinRow => ({ id: String(b._id), kind: b.kind, title: b.title, message: b.message, links: b.links.map(({ label, url }) => ({ label, url })), photos: b.photos.map(shown), by: nameOf(faces, b), from: new Date(b.from).toISOString(), until: new Date(b.until).toISOString(), reads: b.read.length, mine: mayChange(user, b), phase: phaseOf(b, now) });
/** Every one of them, for the people who write them. What ended long ago is left out after the first hundred. */
export async function bulletinRows(user: ReadyUser): Promise<BulletinRow[]> {
  const rows = await Bulletin.find().sort({ until: -1 }).limit(100).lean<BulletinDoc[]>(), faces = await facesOf(rows.flatMap((b) => b.by ?? [])), now = Date.now();
  return rows.map(row(user, faces, now));
}
export async function bulletinRow(user: ReadyUser, id: string): Promise<BulletinRow | null> {
  const b = isValidObjectId(id) ? await Bulletin.findById(id).lean<BulletinDoc>() : null;
  return b && row(user, await facesOf(b.by ? [b.by] : []), Date.now())(b);
}
export const activeStudents = () => User.countDocuments({ role: "student" });

/** Keeps one photo. It is on no announcement yet: saving one does that. */
export async function keepBulletinPhoto(owner: string, data: Buffer, size: { width: number; height: number }) {
  // What it is comes from its bytes, never from its name. Our own page always sends a JPEG.
  if (data.length < 100 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw new UserError("That photo couldn’t be read. Try a JPEG or PNG.");
  if (data.length > PHOTO_MAX) throw new UserError("That photo is too large. Try a smaller one.");
  if (!cloudPhotos() && (await BulletinPhoto.countDocuments({ cloud: { $ne: true } })) >= MOST_KEPT) throw new UserError("There’s no space left for photos. Delete an old announcement first.");
  const made = new BulletinPhoto(), id = String(made._id);
  // If Cloudinary is down, the photo is kept here instead.
  const cloud = cloudPhotos() && (await putPhoto(id, data).then(() => true, (err: Error) => { console.warn("[bulletin photo]", err.message); return false; }));
  await BulletinPhoto.create({ _id: made._id, owner, bytes: data.length, ...size, cloud, posted: false, ...(!cloud && { data }) } as object);
  return { id, ...size };
}
/** The photos as they stand on an announcement, in the order asked for: the ones it had already, and new ones this person added. */
export async function photosToPost(owner: string, ids: string[], had: Shown[]): Promise<Shown[]> {
  const fresh = new Map((await BulletinPhoto.find({ _id: { $in: ids }, owner, posted: false }).select("width height").lean<BulletinPhotoDoc[]>()).map((p) => [String(p._id), { id: String(p._id), width: p.width, height: p.height }])), old = new Map(had.map((p) => [p.id, shown(p)]));
  return [...new Set(ids)].map((id) => { const p = old.get(id) ?? fresh.get(id); if (!p) throw new UserError("One of the photos didn’t arrive. Remove it and add it again."); return p; });
}
export const markPosted = (ids: string[]) => BulletinPhoto.updateMany({ _id: { $in: ids } }, { $set: { posted: true } });
async function forget(rows: Pick<BulletinPhotoDoc, "_id" | "cloud">[]) {
  await Promise.all(rows.map(async (p) => {
    try { if (p.cloud) await dropPhoto(String(p._id)); await BulletinPhoto.deleteOne({ _id: p._id }); }
    // The row stays, so the next clean up tries again.
    catch (err) { await BulletinPhoto.updateOne({ _id: p._id }, { $set: { posted: false } }); console.warn("[bulletin photo]", err instanceof Error ? err.message : err); }
  }));
}
export const dropPhotos = async (ids: string[]) => { if (ids.length) await forget(await BulletinPhoto.find({ _id: { $in: ids } }).select("cloud").lean<BulletinPhotoDoc[]>()); };
/** Photos that were added and never used. */
export const dropUnused = async () => forget(await BulletinPhoto.find({ posted: false, createdAt: { $lt: new Date(Date.now() - DAY) } }).select("cloud").limit(20).lean<BulletinPhotoDoc[]>());
