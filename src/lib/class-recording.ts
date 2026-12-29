import { canStretch, nearlyFits, type Taste } from "./live-fit";

/**
 * The recording of a live class, made and kept on the Architect's own computer. Our server never sees any of it.
 * The video always has the shape of YouTube's player, 16:9, whatever is shared. That is the one shape which fills a phone held
 * upright from side to side, a laptop and a TV.
 */
export const SHAPE = 16 / 9;
/** Code is recorded large, so letters stay sharp on a phone when someone zooms in. A film needs more pictures a second instead. */
export function recordPlan({ light, moving }: Pick<Taste, "light" | "moving">) {
  if (light) return { width: 1920, height: 1080, fps: moving ? 24 : 12, bitrate: 2_500_000 };
  return moving ? { width: 1920, height: 1080, fps: 30, bitrate: 5_000_000 } : { width: 2560, height: 1440, fps: 15, bitrate: 4_000_000 };
}
export type RecordPlan = ReturnType<typeof recordPlan>;

/**
 * Where a shared screen goes in the video. With `fill`, a MacBook's taller screen is widened a little so that no bars are left at the
 * sides. Nothing is ever cut off. A narrow window can't be widened that far without looking odd, so it is shown whole, in the middle.
 */
export function placeIn(width: number, height: number, frame: { width: number; height: number }, fill: boolean) {
  const picture = width / height, space = frame.width / frame.height;
  if (!(width > 0 && height > 0) || nearlyFits(picture, space) || (fill && canStretch(picture, space))) return { x: 0, y: 0, width: frame.width, height: frame.height };
  const by = Math.min(frame.width / width, frame.height / height), w = Math.round(width * by), h = Math.round(height * by);
  return { x: Math.round((frame.width - w) / 2), y: Math.round((frame.height - h) / 2), width: w, height: h };
}

/** MP4 plays on every phone and YouTube likes it best. The others are for browsers that can't write it. */
export const FORMATS = ["video/mp4;codecs=avc1.640033,mp4a.40.2", "video/mp4;codecs=avc1.640033,opus", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"] as const;
export const pickFormat = (can: (type: string) => boolean) => FORMATS.find(can);
export const endingOf = (type: string) => (type.startsWith("video/mp4") ? "mp4" : "webm");

/** What the recorder waits for. `off` was chosen by a person, the other two happened to them. */
export type Hold = "" | "off" | "share" | "net";
/** The recording runs only while the class can really see the screen. It goes on by itself in the same video as soon as nothing is in the way. */
export function holdOf(now: { wanted: boolean; screen: boolean; call: "connecting" | "on" | "again" | "off"; online: boolean }): Hold {
  if (!now.wanted) return "off";
  if (!now.screen) return "share";
  return now.call === "on" && now.online ? "" : "net";
}
/** A connection that is back within this time has cost nobody anything, so no word of the teacher is lost over it. */
export const NET_GRACE_MS = 3000;

/** Where the videos lie in the browser's own storage, and how often the recorder looks whether there is something new to draw. */
export const FOLDER = "class-recordings", TICK_MS = 200;
/**
 * One saved recording. These words lie in a small file beside the video and not in the browser's list of settings, which is written late:
 * after a crash the video would be there and nobody would know of it.
 */
export interface Saved {
  id: string;
  classId: string;
  sessionId: string;
  className: string;
  at: number;
  seconds: number;
  type: string;
  done: boolean;
  /** Optional custom title for YouTube & Lectures (defaults to `youtubeTitle`). */
  title?: string;
  /** Capability-scoped Google resumable upload session URI, kept so interrupted uploads resume from the last chunk. */
  uploadUrl?: string;
  /** Set once YouTube accepts the video as Unlisted. */
  videoId?: string;
  /** Set once the video is published into the class's Lectures tab. */
  lectureId?: string;
}
export const YOUTUBE_UPLOAD_PREFIX = "https://www.googleapis.com/upload/youtube/v3/videos";
export const fileOf = (s: Pick<Saved, "id" | "type">) => `${s.id}.${endingOf(s.type)}`, noteOf = (id: string) => `${id}.json`;
export function readSaved(raw: string): Saved | null {
  let s: Partial<Record<keyof Saved, unknown>> | null; try { s = JSON.parse(raw) as typeof s; } catch { return null; }
  if (!s || typeof s.id !== "string" || !/^[\w-]{1,60}$/.test(s.id) || typeof s.classId !== "string" || typeof s.sessionId !== "string" || typeof s.type !== "string" || typeof s.at !== "number" || !Number.isFinite(s.at)) return null;
  const title = typeof s.title === "string" && s.title.trim() ? s.title.trim().slice(0, 100) : undefined;
  const uploadUrl = typeof s.uploadUrl === "string" && s.uploadUrl.startsWith(YOUTUBE_UPLOAD_PREFIX) ? s.uploadUrl : undefined;
  const videoId = typeof s.videoId === "string" && /^[\w-]{6,20}$/.test(s.videoId) ? s.videoId : undefined;
  const lectureId = typeof s.lectureId === "string" && /^[a-f0-9]{24}$/i.test(s.lectureId) ? s.lectureId : undefined;
  return {
    id: s.id, classId: s.classId, sessionId: s.sessionId,
    className: typeof s.className === "string" ? s.className : "Class",
    at: s.at, seconds: typeof s.seconds === "number" && Number.isFinite(s.seconds) ? s.seconds : 0,
    type: s.type, done: s.done === true,
    ...(title ? { title } : {}),
    ...(uploadUrl ? { uploadUrl } : {}),
    ...(videoId ? { videoId } : {}),
    ...(lectureId ? { lectureId } : {}),
  };
}
/** The newest first. A class whose page was closed and opened again has more than one part, and they are counted in the order they were made. */
export function inParts<S extends Pick<Saved, "sessionId" | "at">>(all: S[]): (S & { part: number })[] {
  const seen = new Map<string, number>();
  return all.toSorted((a, b) => a.at - b.at).map((s) => { const part = (seen.get(s.sessionId) ?? 0) + 1; seen.set(s.sessionId, part); return { ...s, part }; }).reverse();
}
/** A name that every computer accepts, with the day first so that a folder of them is in order. */
export function downloadName(s: Pick<Saved, "className" | "at" | "type"> & { part: number }) {
  const day = new Date(s.at + 5.5 * 3600_000).toISOString().slice(0, 10), name = s.className.replace(/[^\p{L}\p{M}\p{N} _-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Class";
  return `${day} ${name}${s.part > 1 ? ` part ${s.part}` : ""}.${endingOf(s.type)}`;
}
export const fmtSize = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
/** 4:07, or 1:04:07 in a long class. */
export const fmtLength = (seconds: number) => { const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };

/** Clean YouTube title (max 100 chars, no < or > which YouTube rejects), with India date. Honors custom `title` if set. */
export function youtubeTitle(s: Pick<Saved, "className" | "at" | "title"> & { part: number }): string {
  if (s.title?.trim()) {
    return s.title.replace(/[<>]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  }
  const day = new Date(s.at + 5.5 * 3600_000).toISOString().slice(0, 10);
  const clean = s.className.replace(/[<>]+/g, " ").replace(/\s+/g, " ").trim() || "Live Class";
  const suffix = s.part > 1 ? ` (Part ${s.part})` : "";
  const full = `${clean} — ${day}${suffix}`;
  return full.length <= 100 ? full : `${clean.slice(0, Math.max(1, 100 - day.length - suffix.length - 3)).trimEnd()} — ${day}${suffix}`;
}

/** Parses Google's resumable upload `Range: bytes=0-8388607` response header into the next byte offset (8388608). */
export function parseUploadedRange(rangeHeader: string | null): number {
  if (!rangeHeader) return 0;
  const m = rangeHeader.match(/bytes=\d+-(\d+)/i);
  if (!m) return 0;
  const last = Number(m[1]);
  return Number.isSafeInteger(last) && last >= 0 ? last + 1 : 0;
}

/** Base MIME type without codecs parameter (e.g. "video/mp4") for YouTube X-Upload-Content-Type. */
export const baseVideoMime = (type: string) => (type.startsWith("video/mp4") ? "video/mp4" : "video/webm");
