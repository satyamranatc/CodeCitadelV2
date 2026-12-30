import "server-only";
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import type { VideoNow } from "./class-recording";
import { SITE_URL } from "./site";

/**
 * The institute's YouTube channel, joined to CodeCitadel through Google's own sign-in. We never see the password. Google gives us a key that
 * may do two things only: add a video, and read which channel it is. It can't change or delete what is already there.
 */
const id = () => process.env.YOUTUBE_CLIENT_ID?.trim() ?? "", secret = () => process.env.YOUTUBE_CLIENT_SECRET?.trim() ?? "";
/** The key is stored locked, and AUTH0_SECRET is what locks it. Without that there is nowhere safe to put it. */
export const youtubeReady = () => Boolean(id() && secret() && process.env.AUTH0_SECRET);
const UPLOAD = "https://www.googleapis.com/auth/youtube.upload", READ = "https://www.googleapis.com/auth/youtube.readonly";
/** Google compares this with the address given in its console letter by letter. */
export const YOUTUBE_PATH = "/api/integrations/youtube", YOUTUBE_BACK = `${SITE_URL}${YOUTUBE_PATH}/callback`;

/** What can go wrong on the way, in one word. The page says it in full. */
export type Trouble = "denied" | "old" | "scopes" | "key" | "client" | "api" | "channel" | "google" | "slow" | "quota";
export class YouTubeError extends Error { constructor(public why: Trouble, detail = "") { super(`${why}${detail && `: ${detail}`}`); } }

/** One try at connecting. `state` shows that the answer belongs to this browser, and only who holds `proof` can use what Google sends back. */
export function newTry() {
  const state = randomBytes(24).toString("base64url"), proof = randomBytes(48).toString("base64url");
  const ask = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  // "consent" is asked for every time, because Google gives the lasting key only together with that question. "select_account" lets the right channel be chosen.
  ask.search = new URLSearchParams({ client_id: id(), redirect_uri: YOUTUBE_BACK, response_type: "code", scope: `${UPLOAD} ${READ}`, access_type: "offline", prompt: "consent select_account", state, code_challenge: createHash("sha256").update(proof).digest("base64url"), code_challenge_method: "S256" }).toString();
  return { url: ask.toString(), kept: `${state}.${proof}` };
}
/** The proof of the try that this answer belongs to, or null when it belongs to none. */
export function proofOf(kept: string | undefined, state: string | null) {
  const [mine, proof] = (kept ?? "").split("."); if (!mine || !proof || !state) return null;
  const a = Buffer.from(mine), b = Buffer.from(state);
  return a.length === b.length && timingSafeEqual(a, b) ? proof : null;
}

const box = () => { const s = process.env.AUTH0_SECRET; if (!s) throw new YouTubeError("key", "no AUTH0_SECRET"); return Buffer.from(hkdfSync("sha256", s, "", "youtube-key", 32)); };
/** Locks the lasting key before it is stored, so a copy of the database can't add videos. */
export function lock(key: string) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", box(), iv), out = Buffer.concat([c.update(key, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), out]).toString("base64url"); }
export function unlock(locked: string) {
  try { const all = Buffer.from(locked, "base64url"), d = createDecipheriv("aes-256-gcm", box(), all.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(all.subarray(12, 28)); return Buffer.concat([d.update(all.subarray(28)), d.final()]).toString("utf8"); }
  // AUTH0_SECRET was changed since then.
  catch { throw new YouTubeError("key", "it can't be opened"); }
}

const ask = async (url: string, init: RequestInit) => { try { return await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) }); } catch { throw new YouTubeError("google", "no answer"); } };
async function token(what: Record<string, string>) {
  const r = await ask("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: id(), client_secret: secret(), ...what }) });
  const got = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; scope?: string; error?: string };
  if (r.ok && got.access_token) return { access: got.access_token, lasting: got.refresh_token ?? "", scope: got.scope ?? "" };
  // The key or the code isn't good any more, or the ID and secret in our settings are wrong.
  throw new YouTubeError(got.error === "invalid_grant" ? "key" : ["invalid_client", "unauthorized_client", "redirect_uri_mismatch"].includes(got.error ?? "") ? "client" : "google", got.error ?? String(r.status));
}
/** Turns Google's answer into the lasting key. On Google's page each permission has its own box, so one may be missing. */
export async function trade(code: string, proof: string) {
  const got = await token({ grant_type: "authorization_code", code, code_verifier: proof, redirect_uri: YOUTUBE_BACK }), given = got.scope.split(" ");
  if (![UPLOAD, READ].every((s) => given.includes(s)) || !got.lasting) throw new YouTubeError("scopes");
  return got;
}
/** A key for the next hour, made from the lasting one. */
export const hourKey = async (lasting: string) => (await token({ grant_type: "refresh_token", refresh_token: lasting })).access;

/** `long` is whether YouTube takes videos over 15 minutes from it, which a whole class always is. */
export interface Channel { id: string; title: string; long: boolean }
export async function channelOf(access: string): Promise<Channel> {
  const r = await ask("https://www.googleapis.com/youtube/v3/channels?part=snippet,status&mine=true", { headers: { authorization: `Bearer ${access}` } });
  const got = (await r.json().catch(() => ({}))) as { items?: { id: string; snippet?: { title?: string }; status?: { longUploadsStatus?: string } }[]; error?: { errors?: { reason?: string }[] } };
  if (!r.ok) { const why = got.error?.errors?.[0]?.reason ?? String(r.status); throw new YouTubeError(why === "accessNotConfigured" ? "api" : why === "youtubeSignupRequired" ? "channel" : r.status === 401 ? "key" : "google", why); }
  const c = got.items?.[0]; if (!c) throw new YouTubeError("channel");
  return { id: c.id, title: c.snippet?.title ?? "Your channel", long: c.status?.longUploadsStatus === "allowed" };
}
/**
 * How YouTube is getting on with videos that were sent to it. A whole file that arrived isn't a video yet: YouTube reads it afterwards, and
 * may still refuse it. One that YouTube doesn't mention isn't there.
 */
export async function videosNow(access: string, ids: string[]): Promise<VideoNow[]> {
  const r = await ask(`https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: "status", id: ids.join(","), maxResults: "50" })}`, { headers: { authorization: `Bearer ${access}` } });
  const got = (await r.json().catch(() => null)) as { items?: { id: string; status?: { uploadStatus?: string; failureReason?: string; rejectionReason?: string } }[]; error?: { errors?: { reason?: string }[] } } | null;
  if (!r.ok || !Array.isArray(got?.items)) { const why = got?.error?.errors?.[0]?.reason ?? String(r.status); throw new YouTubeError(why === "accessNotConfigured" ? "api" : why === "quotaExceeded" ? "quota" : r.status === 401 ? "key" : "google", why); }
  const by = new Map(got.items.map((v) => [v.id, v.status ?? {}]));
  return ids.map((id): VideoNow => {
    const s = by.get(id), up = s?.uploadStatus;
    if (!s || up === "deleted") return { id, state: "gone", why: "gone" };
    if (up === "failed" || up === "rejected") return { id, state: "refused", why: s.rejectionReason ?? s.failureReason ?? up };
    // Only this one word means that it plays. Whatever else YouTube may say, the file stays where it is.
    return { id, state: up === "processed" ? "ready" : "working", why: "" };
  });
}
/** Tells Google that we don't want the key any more. False when it couldn't be told. */
export const giveBack = async (lasting: string) => { try { const r = await ask("https://oauth2.googleapis.com/revoke", { method: "POST", body: new URLSearchParams({ token: lasting }) }); return r.ok || r.status === 400; } catch { return false; } };

export const YOUTUBE_UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos";
/**
 * Starts a resumable Unlisted upload on YouTube and returns the single-video session URI.
 * Passing `origin` tells Google which browser origin may PUT the video chunks directly to that URI
 * without ever exposing our OAuth access token to the browser.
 */
export async function startResumableUpload(input: {
  access: string;
  title: string;
  description: string;
  size: number;
  mimeType: "video/mp4" | "video/webm";
  origin: string;
}): Promise<string> {
  const url = `${YOUTUBE_UPLOAD_URL}?uploadType=resumable&part=snippet,status&notifySubscribers=false`;
  const r = await ask(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${input.access}`,
      "content-type": "application/json; charset=UTF-8",
      "x-upload-content-length": String(input.size),
      "x-upload-content-type": input.mimeType,
      origin: input.origin,
    },
    body: JSON.stringify({
      snippet: {
        title: input.title.replace(/[<>]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) || "Live Class Recording",
        description: input.description.replace(/[<>]+/g, " ").trim().slice(0, 4000),
        categoryId: "27", // Education
      },
      status: {
        privacyStatus: "unlisted",
        selfDeclaredMadeForKids: false,
      },
    }),
  });
  if (!r.ok) {
    const got = (await r.json().catch(() => ({}))) as { error?: { errors?: { reason?: string }[] } };
    const why = got.error?.errors?.[0]?.reason ?? String(r.status);
    if (why === "quotaExceeded" || why === "uploadLimitExceeded") throw new YouTubeError("quota", why);
    if (why === "accessNotConfigured") throw new YouTubeError("api", why);
    if (why === "youtubeSignupRequired") throw new YouTubeError("channel", why);
    if (r.status === 401) throw new YouTubeError("key", why);
    throw new YouTubeError("google", why);
  }
  const location = r.headers.get("location") ?? "";
  if (!location.startsWith(YOUTUBE_UPLOAD_URL)) {
    throw new YouTubeError("google", "missing upload location");
  }
  return location;
}
