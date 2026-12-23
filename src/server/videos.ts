import "server-only";
import sharp from "sharp";
import { UserError } from "@/lib/action";
import { cloudPhotos, dropVideo, videoFacts, videoFrame, videoPass, videoSound } from "@/lib/cloud-photos";
import { PostImage } from "@/lib/models";
import type { PostImageDoc } from "@/lib/types";
import { MOST_MB, MOST_SECONDS } from "@/lib/video";
import { heardIn } from "./career/speech";

const warn = (err: unknown) => console.warn("[video]", err instanceof Error ? err.message.slice(0, 160) : err);
/** Deletes videos that were sent but never posted. If Cloudinary can't be reached, its row stays for the next try. */
async function dropUnposted(where: object) {
  for (const { _id, owner } of await PostImage.find({ ...where, waiting: true }).select("owner").limit(20).lean<PostImageDoc[]>()) {
    // Taken out first, so a video that is being posted at this very moment is never deleted.
    if (!(await PostImage.deleteOne({ _id, waiting: true } as object)).deletedCount) continue;
    await dropVideo(String(_id)).catch(async (err) => { warn(err); await PostImage.create({ _id, owner, cloud: true, video: true, waiting: true } as object); });
  }
}
export const dropOldVideos = () => dropUnposted({ createdAt: { $lt: new Date(Date.now() - 86_400_000) } });

/** A place for one video, and a pass to send it there. Whatever this person sent before and never posted goes. */
export async function placeForVideo(owner: string) {
  if (!cloudPhotos()) throw new UserError("Videos aren't set up here yet. Tell the office.");
  await dropUnposted({ owner });
  const made = await PostImage.create({ owner, cloud: true, video: true, waiting: true } as object) as unknown as PostImageDoc, id = String(made._id);
  return { id, ...videoPass(id) };
}
export const forgetVideo = (id: string, owner: string) => dropUnposted({ _id: id, owner });

const CELL = 480, ACROSS = 3, PER_SHEET = 6, EVERY = 5;
/** Six pictures on one sheet, left to right and down, because an AI reads one large photo faster than six small ones. */
const sheet = (frames: Buffer[]) => sharp({ create: { width: CELL * Math.min(ACROSS, frames.length), height: CELL * Math.ceil(frames.length / ACROSS), channels: 3, background: "#000" } })
  .composite(frames.map((input, i) => ({ input, left: (i % ACROSS) * CELL, top: Math.floor(i / ACROSS) * CELL }))).jpeg({ quality: 80 }).toBuffer();

/** Looks at what really arrived: its length, a picture from every five seconds or less, and what is said in it. */
export async function readVideo(id: string, owner: string) {
  if (!(await PostImage.exists({ _id: id, owner, waiting: true } as object))) throw new UserError("That video isn't here any more. Add it again.");
  const facts = await videoFacts(id).catch((err) => { warn(err); throw new UserError("That video couldn't be read. Try again, or choose another one."); });
  if (facts.seconds > MOST_SECONDS + 1) throw new UserError("Videos can be up to 1 minute 30 seconds. Trim it and try again.");
  if (facts.bytes > MOST_MB * 1024 * 1024) throw new UserError(`Videos can be up to ${MOST_MB} MB.`);
  const n = Math.max(4, Math.ceil(facts.seconds / EVERY));
  try {
    const [frames, sound] = await Promise.all([Promise.all(Array.from({ length: n }, (_, i) => videoFrame(id, ((i + 0.5) * facts.seconds) / n))), facts.sound ? videoSound(id) : null]);
    const cells = await Promise.all(frames.map((f) => sharp(f).resize(CELL, CELL, { fit: "contain", background: "#000" }).jpeg().toBuffer()));
    const [size, spoken, ...sheets] = await Promise.all([sharp(frames[0]).metadata(), sound ? heardIn(sound) : "", ...Array.from({ length: Math.ceil(n / PER_SHEET) }, (_, i) => sheet(cells.slice(i * PER_SHEET, (i + 1) * PER_SHEET)))]);
    // The shape comes from a picture, since a phone's video can be stored on its side.
    return { width: size.width, height: size.height, seconds: Math.round(facts.seconds), sheets, spoken };
  } catch (err) { warn(err); throw new UserError("We couldn't check that video just now. It is still here, so press Post again in a minute."); }
}
/** Marks it as posted. Works once, so two quick presses can't make two posts from one video. */
export async function claimVideo(id: string, owner: string) {
  if (!(await PostImage.updateOne({ _id: id, owner, waiting: true } as object, { $unset: { waiting: 1 } })).modifiedCount) throw new UserError("That video was already posted.");
}
