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
async function call(action: "upload" | "destroy", fields: Record<string, string>, file?: Buffer, kind: "image" | "raw" = "image") {
  const a = account();
  if (!a) throw new Error("Cloudinary isn't set up.");
  const signed: Record<string, string> = { ...fields, timestamp: String(Math.floor(Date.now() / 1000)) };
  const signature = createHash("sha1").update(Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&") + a.secret).digest("hex");
  const form = new FormData();
  for (const [k, v] of Object.entries({ ...signed, api_key: a.key, signature })) form.set(k, v);
  if (file) form.set("file", new Blob([new Uint8Array(file)], { type: kind === "raw" ? "application/octet-stream" : "image/jpeg" }), kind === "raw" ? "file" : "photo.jpg");
  const r = await fetch(`https://api.cloudinary.com/v1_1/${a.name}/${kind}/${action}`, { method: "POST", body: form, signal: AbortSignal.timeout(20_000) });
  // Only the status is logged: the answer can repeat the key.
  if (!r.ok) throw new Error(`Cloudinary ${action} failed with ${r.status}`);
}
const named = (id: string) => `codecitadel/${id}`;
/** The name is the photo's own id, so sending the same one twice can't make two. */
export const putPhoto = (id: string, data: Buffer) => call("upload", { public_id: named(id) }, data);
export const dropPhoto = (id: string) => call("destroy", { invalidate: "true", public_id: named(id) });
/** `{w}` is replaced with a width, so the browser picks the size its screen needs. */
export const photoUrl = (id: string) => { const a = account(); return a && `https://res.cloudinary.com/${a.name}/image/upload/f_auto,q_auto,c_limit,w_{w}/${named(id)}`; };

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
