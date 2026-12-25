import "server-only";
import { createHash } from "node:crypto";

/**
 * Community photos on Cloudinary, so they come from a CDN near the reader, in the right size and format, and stay out of
 * the small free database. CLOUDINARY_URL is the one value its dashboard gives: cloudinary://key:secret@name.
 * Without it, photos stay in the database as before.
 */
function account() {
  const m = (process.env.CLOUDINARY_URL ?? "").trim().match(/^cloudinary:\/\/(\w+):([\w-]+)@([\w-]+)/);
  return m ? { key: m[1]!, secret: m[2]!, name: m[3]! } : null;
}
export const cloudPhotos = () => account() !== null;
function sign(fields: Record<string, string>) {
  const a = account();
  if (!a) throw new Error("Cloudinary isn't set up.");
  const signed: Record<string, string> = { ...fields, timestamp: String(Math.floor(Date.now() / 1000)) };
  const signature = createHash("sha1").update(Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&") + a.secret).digest("hex");
  return { a, all: { ...signed, api_key: a.key, signature } as Record<string, string> };
}
async function call(action: "upload" | "destroy" | "explicit", fields: Record<string, string>, file?: Buffer, kind: "image" | "raw" | "video" = "image") {
  const { a, all } = sign(fields), form = new FormData();
  for (const [k, v] of Object.entries(all)) form.set(k, v);
  if (file) form.set("file", new Blob([new Uint8Array(file)], { type: kind === "raw" ? "application/octet-stream" : "image/jpeg" }), kind === "raw" ? "file" : "photo.jpg");
  const r = await fetch(`https://api.cloudinary.com/v1_1/${a.name}/${kind}/${action}`, { method: "POST", body: form, signal: AbortSignal.timeout(20_000) });
  // Only the status is logged: the answer can repeat the key.
  if (!r.ok) throw new Error(`Cloudinary ${action} failed with ${r.status}`);
  return (await r.json().catch(() => ({}))) as Record<string, unknown>;
}
const named = (id: string) => `codecitadel/${id}`;
/** The name is the photo's own id, so sending the same one twice can't make two. */
export const putPhoto = (id: string, data: Buffer) => call("upload", { public_id: named(id) }, data);
export const dropPhoto = (id: string) => call("destroy", { invalidate: "true", public_id: named(id) });
/** `{w}` is replaced with a width, so the browser picks the size its screen needs. */
export const photoUrl = (id: string) => { const a = account(); return a && `https://res.cloudinary.com/${a.name}/image/upload/f_auto,q_auto,c_limit,w_{w}/${named(id)}`; };

/** The photo itself, for someone who saves it. */
export async function photoFile(id: string) {
  const url = photoUrl(id), r = url && (await fetch(url.replace("f_auto", "f_jpg").replace("{w}", "2000"), { signal: AbortSignal.timeout(20_000) }));
  if (!r || !r.ok) throw new Error(`Cloudinary photo failed with ${r ? r.status : "no account"}`);
  return new Uint8Array(await r.arrayBuffer());
}

/** PDFs are kept as "authenticated": only an address signed with our secret opens one, and only our own server ever asks. */
function fileAddress(id: string) {
  const a = account();
  return a && `https://res.cloudinary.com/${a.name}/raw/authenticated/s--${createHash("sha1").update(named(id) + a.secret).digest("base64url").slice(0, 8)}--/${named(id)}`;
}
export async function getFile(id: string) {
  const url = fileAddress(id), r = url && (await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) }));
  if (!r || !r.ok) throw new Error(`Cloudinary file failed with ${r ? r.status : "no account"}`);
  return new Uint8Array(await r.arrayBuffer());
}
/** Read back once before it counts as kept, because an account can be set to refuse giving PDFs out. */
export async function putFile(id: string, data: Buffer) {
  await call("upload", { public_id: named(id), type: "authenticated" }, data, "raw");
  if ((await getFile(id)).length !== data.length) throw new Error("Cloudinary gave back a different file");
}
export const dropFile = (id: string) => call("destroy", { invalidate: "true", public_id: named(id), type: "authenticated" }, undefined, "raw");

/**
 * Videos are too large to pass through our server, so the browser sends them straight to Cloudinary with a pass made here for one
 * name. The pass can't replace a video that is already there, so nobody can swap one after it was checked. Like PDFs they are
 * "authenticated": until we give out a signed address, nobody can watch.
 */
export function videoPass(id: string) {
  const { a, all } = sign({ public_id: named(id), type: "authenticated", overwrite: "false", allowed_formats: "mp4,mov,m4v,webm,mkv,3gp" });
  return { url: `https://api.cloudinary.com/v1_1/${a.name}/video/upload`, fields: all };
}
const videoAddress = (id: string, how: string, ext: string) => {
  const a = account(), path = `${how}/${named(id)}.${ext}`;
  return a && `https://res.cloudinary.com/${a.name}/video/authenticated/s--${createHash("sha1").update(path + a.secret).digest("base64url").slice(0, 8)}--/${path}`;
};
const PLAY = "c_limit,h_1280,w_1280/q_auto,vc_h264,ac_aac", KEY = { type: "authenticated" };
/** An MP4 every phone and laptop can play, at most 1280 on its longer side. */
export const videoUrl = (id: string) => videoAddress(id, PLAY, "mp4");
export const posterUrl = (id: string) => videoAddress(id, "so_0.5,c_limit,h_960,w_960,q_auto", "jpg");
/** What really arrived, from Cloudinary and not from the browser. */
export async function videoFacts(id: string) {
  const r = await call("explicit", { ...KEY, public_id: named(id), media_metadata: "true" }, undefined, "video") as { width?: number; height?: number; bytes?: number; video_metadata?: { duration?: number; rotation?: number; has_video?: boolean; audio?: { codec?: string } } }, m = r.video_metadata;
  if (!m?.duration || !r.width || !r.height || m.has_video === false) throw new Error("Cloudinary didn't say what is in the video");
  return { width: r.width, height: r.height, bytes: r.bytes ?? 0, seconds: m.duration, sound: Boolean(m.audio && Object.keys(m.audio).length) };
}
async function part(url: string | null) {
  const r = url && (await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(25_000) }));
  if (!r || !r.ok) throw new Error(`Cloudinary video part failed with ${r ? r.status : "no account"}`);
  return Buffer.from(await r.arrayBuffer());
}
export const videoFrame = (id: string, at: number) => part(videoAddress(id, `so_${at.toFixed(1)},c_limit,h_480,w_480`, "jpg"));
export const videoSound = (id: string) => part(videoAddress(id, "br_48k", "mp3"));
/** Started once a video is approved, so it is ready by the time people scroll to it. */
export const readyVideo = (id: string) => call("explicit", { ...KEY, public_id: named(id), eager: `${PLAY}/mp4`, eager_async: "true" }, undefined, "video");
export const dropVideo = (id: string) => call("destroy", { ...KEY, invalidate: "true", public_id: named(id) }, undefined, "video");
/** Deletes a photo or a video, whichever it is. */
export const dropMedia = (m: { id: unknown; video?: unknown }) => (m.video ? dropVideo : dropPhoto)(String(m.id));
