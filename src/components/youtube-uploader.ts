"use client";
import { unstable_isUnrecognizedActionError as isOldPage } from "next/navigation";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { baseVideoMime, downloadName, fmtLength, fmtSize, type Saved, toSend, unsure, type VideoNow, whyRefused, youtubeTitle } from "@/lib/class-recording";
import { type Answer, Halt, type Halted, type Road, sendVideo, waitFor } from "@/lib/youtube-send";
import { publishRecordedLecture } from "@/server/actions/youtube";
import { allSaved, deleteSaved, openSaved, updateSavedNote } from "./class-recorder";

/**
 * Takes finished recordings to YouTube as Unlisted and puts them into the class's Lectures, for The Architect only. The video goes straight
 * from this browser to Google, so nothing of it passes our server.
 *
 * Once somebody has said "upload", it goes on until it is done. Every step is written beside the recording on this computer (`send`,
 * `uploadUrl`, `videoId`, `lectureId`), so a lost connection, a closed laptop or a crash only means that it goes on later from that step.
 * One recording is sent at a time, by one tab, and never during a live class: the class needs the internet more. What to do after each
 * failure is in lib/youtube-send.ts. YouTube may still refuse a video that has arrived, so the file stays until YouTube says that it plays.
 */
const LOGS_KEY = "cc_recording_logs_v1";
const AUTO_DELETE_KEY = "cc_auto_delete_after_upload";
const MAX_LOGS = 60;

/** `waiting` goes on by itself, `paused` was a person, and `error` needs one. */
export type UploadStage = "waiting" | "starting" | "uploading" | "publishing" | "cleaning" | "paused" | "done" | "error";
/** What it waits for: its turn, the end of a live class, the internet, the next try, or tomorrow. */
export type Waits = "turn" | "class" | "offline" | "again" | "quota";
export interface UploadProgress {
  id: string;
  classId: string;
  title: string;
  state: UploadStage;
  sent: number;
  total: number;
  percent: number;
  /** About how long it still takes. */
  left?: number | undefined;
  why?: Waits | Halted | "reload" | undefined;
  videoId?: string | undefined;
  lectureId?: string | undefined;
  error?: string | undefined;
}

export type LogKind = "recorded" | "uploading" | "uploaded" | "lecture" | "deleted" | "error";

export interface RecordingLogEntry {
  id: string;
  recordingId: string;
  at: number;
  classId: string;
  className: string;
  title: string;
  fileName: string;
  size: number;
  seconds: number;
  kind: LogKind;
  detail: string;
  videoId?: string;
  lectureId?: string;
}

export type PendingPromptItem = Saved & { part: number; size: number };
type Item = Saved & { part: number; size: number };

let logsCache: RecordingLogEntry[] | null = null, autoDeleteCache: boolean | null = null, prompts: PendingPromptItem[] = [];
const listeners = new Set<() => void>();
const notify = () => { for (const fn of [...listeners]) fn(); };
/** Asks for the titles one after another, when more than one class was finished. */
export function queueUploadPrompt(item: PendingPromptItem) { if (!prompts.some((p) => p.id === item.id)) { prompts = [...prompts, item]; notify(); } }
export function dismissUploadPrompt() { if (prompts.length) { prompts = prompts.slice(1); notify(); } }

const readLogs = (): RecordingLogEntry[] => {
  if (typeof window === "undefined") return [];
  if (logsCache) return logsCache;
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    logsCache = Array.isArray(parsed) ? (parsed as RecordingLogEntry[]).slice(0, MAX_LOGS) : [];
  } catch {
    logsCache = [];
  }
  return logsCache;
};

export function addRecordingLog(entry: Omit<RecordingLogEntry, "id" | "at">) {
  if (typeof window === "undefined") return;
  const full: RecordingLogEntry = { ...entry, id: crypto.randomUUID(), at: Date.now() };
  const next = [full, ...readLogs()].slice(0, MAX_LOGS);
  logsCache = next;
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  notify();
}

export function clearRecordingLogs(classId?: string) {
  if (typeof window === "undefined") return;
  const next = classId ? readLogs().filter((l) => l.classId !== classId) : [];
  logsCache = next;
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  notify();
}

export function recordSavedEvent(s: Saved & { part: number; size?: number }) {
  addRecordingLog({
    recordingId: s.id,
    classId: s.classId,
    className: s.className,
    title: youtubeTitle(s),
    fileName: downloadName(s),
    size: s.size ?? 0,
    seconds: s.seconds,
    kind: "recorded",
    detail: `Saved locally (${fmtLength(s.seconds)}${s.size ? `, ${fmtSize(s.size)}` : ""})`,
  });
}

export function getAutoDeleteAfterUpload(): boolean {
  if (typeof window === "undefined") return true;
  if (autoDeleteCache !== null) return autoDeleteCache;
  try {
    const v = localStorage.getItem(AUTO_DELETE_KEY);
    autoDeleteCache = v === null ? true : v === "1";
  } catch {
    autoDeleteCache = true;
  }
  return autoDeleteCache;
}

export function setAutoDeleteAfterUpload(on: boolean) {
  autoDeleteCache = on;
  try {
    localStorage.setItem(AUTO_DELETE_KEY, on ? "1" : "0");
  } catch {
    // ignore
  }
  notify();
}

/* How each upload is doing, in this tab and in others */
let mine: Record<string, UploadProgress> = {}, theirs: Record<string, UploadProgress> = {}, shown: Record<string, UploadProgress> = {};
const heard = new Map<string, number>();
const BUSY: UploadStage[] = ["starting", "uploading", "publishing", "cleaning"];
export const isBusy = (u: Pick<UploadProgress, "state"> | undefined) => Boolean(u && BUSY.includes(u.state));
/** Another tab that is at work knows better than one that only waits for its turn. */
const draw = () => { const all = { ...mine }; for (const [id, u] of Object.entries(theirs)) if (!isBusy(all[id])) all[id] = u; shown = all; guard(); notify(); };
type Word = { id: string; now: UploadProgress | null } | { pause: string };
const wire = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("youtube-uploads"), QUIET_MS = 12_000;
let toldAt = 0;
if (wire) wire.onmessage = (e: MessageEvent<Word>) => {
  if ("pause" in e.data) { if (controllers.has(e.data.pause)) pauseUpload(e.data.pause); return; }
  const { id, now } = e.data, next = { ...theirs }; if (now && isBusy(now)) { next[id] = now; heard.set(id, Date.now()); setTimeout(() => { if (Date.now() - (heard.get(id) ?? 0) >= QUIET_MS) forget(id); }, QUIET_MS + 50); } else { delete next[id]; heard.delete(id); }
  theirs = next; draw();
};
/** Nothing heard from that tab for a while: it was closed. */
const forget = (id: string) => { if (!theirs[id]) return; const next = { ...theirs }; delete next[id]; theirs = next; draw(); };
const setProgress = (id: string, next: UploadProgress | null) => {
  const was = mine[id], all = { ...mine }; if (next) all[id] = next; else delete all[id];
  mine = all; draw();
  // Others hear of every new step at once, and of the bytes about once a second.
  if (was?.state !== next?.state || Date.now() - toldAt > 1000) { toldAt = Date.now(); wire?.postMessage({ id, now: next } satisfies Word); }
};
const warnClose = (e: BeforeUnloadEvent) => e.preventDefault();
let guarded = false;
/** It would go on the next time, but whoever closes the page now may think that it is done. */
function guard() {
  const on = Object.values(mine).some(isBusy); if (on === guarded) return; guarded = on;
  if (on) window.addEventListener("beforeunload", warnClose); else window.removeEventListener("beforeunload", warnClose);
}
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const EMPTY_MAP: Record<string, UploadProgress> = {}, EMPTY_LOGS: RecordingLogEntry[] = [];
export const useUploads = () => useSyncExternalStore(subscribe, () => shown, () => EMPTY_MAP);
export const useRecordingLogs = () => useSyncExternalStore(subscribe, readLogs, () => EMPTY_LOGS);
export const useAutoDeleteAfterUpload = () => useSyncExternalStore(subscribe, getAutoDeleteAfterUpload, () => true);
export const usePendingUploadPrompt = () => useSyncExternalStore(subscribe, () => prompts[0] ?? null, () => null);

/* ---- On its way ---- */
const controllers = new Map<string, AbortController>();
/** Stops an upload, here or in the tab that is at it. What has arrived stays at YouTube for about a week. */
export function pauseUpload(id: string) {
  const ac = controllers.get(id);
  if (!ac) { if (theirs[id]) wire?.postMessage({ pause: id } satisfies Word); return; }
  void updateSavedNote(id, { send: undefined }).catch(() => {}); ac.abort();
}
const stopped = () => new DOMException("Stopped", "AbortError");
/** A pause that ends early when the internet is back. */
const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((ok, no) => {
  if (signal.aborted) return no(stopped());
  const end = (f: () => void) => () => { clearTimeout(t); signal.removeEventListener("abort", quit); window.removeEventListener("online", wake); f(); };
  const wake = end(ok), quit = end(() => no(stopped())), t = setTimeout(wake, ms); signal.addEventListener("abort", quit); window.addEventListener("online", wake);
});
const inTime = (signal: AbortSignal, ms: number) => { const c = new AbortController(), t = setTimeout(() => c.abort(new TypeError("too slow")), ms), quit = () => c.abort(signal.reason); signal.addEventListener("abort", quit); return { signal: c.signal, done: () => { clearTimeout(t); signal.removeEventListener("abort", quit); } }; };
async function ask(url: string, init: RequestInit, signal: AbortSignal, ms = 30_000) {
  const t = inTime(signal, ms); try { const r = await fetch(url, { ...init, signal: t.signal }), text = await r.text(); return { status: r.status, ok: r.ok, range: r.headers.get("range"), text }; } catch (e) { throw signal.aborted ? stopped() : e; } finally { t.done(); }
}
const read = <T,>(text: string): Partial<T> => { try { return (JSON.parse(text) ?? {}) as Partial<T>; } catch { return {}; } };
const answer = (status: number, range: string | null, text: string): Answer => { const d = read<{ id: string; error: { errors?: { reason?: string }[] } }>(text); return { status, range, id: d.id, reason: d.error?.errors?.[0]?.reason }; };
/** No byte has moved for this long. A line that died without saying so would otherwise be waited for all evening. */
const STILL_MS = 60_000;
/** Sends one piece. Only this older way tells how much of it has gone already. */
function putPiece(url: string, piece: Blob, headers: Record<string, string>, signal: AbortSignal, moved: (bytes: number) => void): Promise<Answer> {
  if (typeof XMLHttpRequest === "undefined") return ask(url, { method: "PUT", headers, body: piece }, signal, 10 * STILL_MS).then((r) => answer(r.status, r.range, r.text));
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); let still: ReturnType<typeof setTimeout>;
    const quit = () => x.abort(), alive = () => { clearTimeout(still); still = setTimeout(quit, STILL_MS); }, end = (f: () => void) => () => { clearTimeout(still); signal.removeEventListener("abort", quit); f(); };
    x.open("PUT", url); for (const [k, v] of Object.entries(headers)) x.setRequestHeader(k, v);
    x.upload.onprogress = (e) => { alive(); moved(e.loaded); };
    x.onload = end(() => ok(answer(x.status, x.getResponseHeader("range"), x.responseText))); x.onerror = x.onabort = end(() => no(signal.aborted ? stopped() : new TypeError("The line broke")));
    signal.addEventListener("abort", quit); if (signal.aborted) return no(stopped()); alive(); x.send(piece);
  });
}
/** Our server's answer when it can't give an address, and whether asking again by itself would help. */
function noAddress(status: number, d: { error?: string; trouble?: string }): Error {
  const say = d.error ?? "The upload couldn’t start.";
  if (d.trouble === "quota") return new Halt("quota", say);
  if (d.trouble === "key") return new Halt("key", say);
  if (["channel", "client", "api"].includes(d.trouble ?? "")) return new Halt("setup", say);
  if (status === 401 || status === 403) return new Halt("signin", status === 401 ? "You were signed out. Sign in again, and it goes on by itself." : say);
  if (status === 404) return new Halt("class", "This class was deleted, so there is nowhere to put the lecture. The recording is still on this computer.");
  return status === 400 || status === 413 ? new Halt("size", "YouTube can’t take this file as it is. Save a copy and upload it at youtube.com.") : new Error(say);
}
/** A live class, in any tab of this browser, needs the internet more than an upload does. */
const inClass = async () => Boolean((await navigator.locks?.query?.().catch(() => null))?.held?.some((l) => l.name?.startsWith("live-class:")));
/** One after another, whichever tab they were asked for in. When the tab at work is closed, the next one goes on in its place. */
let line: Promise<unknown> = Promise.resolve();
function inLine<T>(signal: AbortSignal, work: () => Promise<T>): Promise<T> {
  if (navigator.locks) return navigator.locks.request("youtube-uploads", { signal }, work) as Promise<T>;
  const mine = line.then(work); line = mine.catch(() => {}); return mine;
}

async function deliver(id: string, signal: AbortSignal): Promise<string | null> {
  // Read again, because another tab may have finished it, or stopped it, while this one waited.
  const s: Item | undefined = (await allSaved()).find((x) => x.id === id); if (!s || !s.send) { setProgress(id, null); return null; }
  const title = youtubeTitle(s), base = { id, classId: s.classId, title, total: s.size };
  const log = (kind: LogKind, detail: string, more: { videoId?: string; lectureId?: string } = {}) => addRecordingLog({ recordingId: id, classId: s.classId, className: s.className, title, fileName: downloadName(s), size: s.size, seconds: s.seconds, kind, detail, ...more });
  let sent = mine[id]?.sent ?? 0, from = { at: Date.now(), sent }, waits: Waits | "" = "", videoId = s.videoId;
  const show = (state: UploadStage, more: Partial<UploadProgress> = {}) => setProgress(id, { ...base, state, sent, percent: videoId ? 100 : Math.min(99, Math.floor((sent / Math.max(1, s.size)) * 100)), videoId, ...more });
  const clear = async (busyLine = true) => {
    for (;;) {
      if (signal.aborted) throw stopped();
      const why: Waits | "" = navigator.onLine === false ? "offline" : busyLine && (await inClass()) ? "class" : ""; if (!why) break;
      if (waits !== why) { waits = why; show("waiting", { why }); } await sleep(5000, signal);
    }
    if (waits === "offline" || waits === "class") { waits = ""; from = { at: Date.now(), sent }; show("uploading"); }
  };
  if (!videoId) {
    show("starting"); const file = await openSaved(s).catch(() => { throw new Halt("file", "The recording is no longer in this browser."); });
    const type = baseVideoMime(s.type), total = file.size;
    const news = (now: number) => {
      // A steady number: what the last half minute or more came to, not what the last second did.
      sent = now; const secs = (Date.now() - from.at) / 1000, speed = (sent - from.sent) / secs; if (secs > 90) from = { at: Date.now() - 30_000, sent: sent - speed * 30 };
      show("uploading", secs > 4 && speed > 0 ? { left: Math.round((total - sent) / speed) } : {});
    };
    const road: Road = {
      start: async () => {
        const r = await ask("/api/integrations/youtube/upload", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ classId: s.classId, title, size: total, mimeType: type }) }, signal), d = read<{ uploadUrl: string; error: string; trouble: string }>(r.text);
        if (!r.ok || !d.uploadUrl) throw noAddress(r.status, d);
        log("uploading", `Started to upload (${fmtSize(total)})`); return d.uploadUrl;
      },
      put: async (url, a, b) => {
        try { return await putPiece(url, file.slice(a, b), { "Content-Type": type, "Content-Range": `bytes ${a}-${b - 1}/${total}` }, signal, (n) => news(a + n)); }
        // The fault may be here and not on the line: the browser threw the file away, or the disk can't read it.
        catch (e) { if (!signal.aborted) await file.slice(a, a + 1).arrayBuffer().catch(() => { throw new Halt("file", "This computer can’t read the recording any more."); }); throw e; }
      },
      ask: async (url) => { const r = await ask(url, { method: "PUT", headers: { "Content-Range": `bytes */${total}` } }, signal); return answer(r.status, r.range, r.text); },
      keep: (url) => updateSavedNote(id, { uploadUrl: url }), clear, sleep: (ms) => sleep(ms, signal), now: () => Date.now(),
      tell: (n) => { if (n.waiting) { sent = n.sent; waits = "again"; show("waiting", { why: "again" }); } else { if (waits) from = { at: Date.now(), sent: n.sent }; waits = ""; news(n.sent); } },
    };
    videoId = await sendVideo(total, s.uploadUrl, road);
    // Written down before anything else. If this fails, YouTube is asked again at the old address and says the same id.
    await updateSavedNote(id, { videoId, uploadUrl: undefined }); log("uploaded", `Uploaded as Unlisted (youtu.be/${videoId})`, { videoId });
  }
  show("publishing");
  for (let n = 1; ; n++) {
    await clear(false);
    let r; try { r = await publishRecordedLecture({ classId: s.classId, videoId, title, recordedAt: s.at, seconds: s.seconds, /* It is there already when YouTube refused the first upload. Then that lecture gets the new video. */ ...(s.lectureId && { lectureId: s.lectureId }) }); }
    catch (e) { if (isOldPage(e)) throw new Old(); show("waiting", { why: "again" }); await sleep(waitFor(n), signal); continue; }
    if (!r.ok || !r.data) throw new Halt("class", `The video is on YouTube, but it isn’t in Lectures yet. ${r.ok ? "" : r.message}`.trim());
    const { lectureId } = r.data, tidy = getAutoDeleteAfterUpload();
    await updateSavedNote(id, { videoId, lectureId, send: undefined, uploadUrl: undefined, tidy: tidy || undefined }); log("lecture", `Added to Lectures of ${s.className}`, { videoId, lectureId });
    show("done", { lectureId });
    toast.success(`“${title}” is in Lectures`, { description: tidy ? `Unlisted on YouTube. The file on this computer goes once the video plays there.` : "Unlisted on YouTube.", duration: 12_000 });
    watchUploaded(30_000); return videoId;
  }
}
/** The site was updated while this page was open, so it can't talk to it any more. */
class Old extends Error {}

/** What a person can mend somewhere else. It is tried again by itself, so the wish to upload stays. */
const LATER: Halted[] = ["quota", "key", "signin", "setup"], LIMIT_MS = 60 * 60_000;
let later: ReturnType<typeof setTimeout> | undefined;
/** Uploads one recording and puts it into Lectures. `quiet` is for one that goes on by itself: then nobody is told what they know already. */
export async function uploadRecording(saved: Saved & { part: number; size?: number }, { quiet = false } = {}): Promise<string | null> {
  const { id } = saved; if (controllers.has(id)) return null;
  const ac = new AbortController(); controllers.set(id, ac); const title = youtubeTitle(saved), total = saved.size ?? 0;
  const show = (state: UploadStage, more: Partial<UploadProgress> = {}) => { const was = mine[id]; setProgress(id, { id, classId: saved.classId, title, total, sent: was?.sent ?? 0, percent: was?.percent ?? 0, videoId: was?.videoId ?? saved.videoId, state, ...more }); };
  try {
    show("waiting", { why: "turn" }); await updateSavedNote(id, { send: true });
    return await inLine(ac.signal, () => deliver(id, ac.signal));
  } catch (e) {
    if ((e as Error)?.name === "AbortError") { show("paused"); return null; }
    if (e instanceof Old) { show("error", { why: "reload", error: "CodeCitadel was updated. Refresh this page, and it goes on by itself." }); return null; }
    const why = e instanceof Halt ? e.why : "lost", text = e instanceof Halt ? e.message : "The upload stopped. Try again.", mended = LATER.includes(why); if (!(e instanceof Halt)) console.warn("[youtube]", e);
    if (why === "quota") { clearTimeout(later); later = setTimeout(() => void sendWaiting(), LIMIT_MS); show("waiting", { why, error: undefined }); }
    else show("error", { why, error: text });
    if (!mended) await updateSavedNote(id, { send: undefined }).catch(() => {});
    if (!quiet) {
      addRecordingLog({ recordingId: id, classId: saved.classId, className: saved.className, title, fileName: downloadName(saved), size: total, seconds: saved.seconds, kind: "error", detail: text, videoId: mine[id]?.videoId });
      toast.error(`“${title}” isn’t on YouTube yet`, { description: why === "quota" ? "YouTube’s limit for today is reached. It goes on by itself, tomorrow at the latest, when CodeCitadel is open." : text, duration: 15_000 });
    }
    return null;
  } finally { controllers.delete(id); }
}
/** Goes on with everything that was asked for and isn't done: after a closed browser, a new connection to YouTube, or a day's limit. */
export async function sendWaiting() { for (const s of (await allSaved().catch(() => [])).toReversed()) if (toSend(s) && !controllers.has(s.id)) void uploadRecording(s, { quiet: true }); }

/* ---- Does the video really play? ---- */
/** The waits between two looks. YouTube needs minutes for a short video and may need hours for a whole class. */
const LOOKS = [30_000, 60_000, 120_000, 300_000];
/** A video that has just arrived isn't always known everywhere at YouTube, so it counts as gone only after this many looks in a row. */
const GONE_AFTER = 3;
const missing = new Map<string, number>();
let looking: ReturnType<typeof setTimeout> | undefined, turn = 0, askTrouble = "";
const sayTrouble = (now: string) => { if (askTrouble !== now) { askTrouble = now; notify(); } };
/** Why YouTube can't be asked at the moment, or empty. */
export const useAskTrouble = () => useSyncExternalStore(subscribe, () => askTrouble, () => "");

/** Starts looking after uploaded recordings, and goes on until YouTube has said its last word on each of them. */
export function watchUploaded(wait = 0) {
  if (typeof window === "undefined") return;
  clearTimeout(looking);
  const mine = ++turn;
  let n = 0;
  const look = async () => {
    const left = await checkUploaded().catch(() => true);
    if (left && mine === turn) looking = setTimeout(look, LOOKS[Math.min(n++, LOOKS.length - 1)]);
  };
  looking = setTimeout(look, wait);
}

/** One look at all of them. True while there is something left to ask. Only one open tab asks at a time. */
export async function checkUploaded(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.locks) return askYouTube();
  return navigator.locks.request("youtube-accepted", { ifAvailable: true }, (lock) => (lock ? askYouTube() : true));
}
async function askYouTube(): Promise<boolean> {
  const waiting = (await allSaved()).filter(unsure).slice(0, 50);
  if (!waiting.length) { sayTrouble(""); return false; }
  const r = await fetch(`/api/integrations/youtube/videos?ids=${waiting.map((s) => s.videoId).join(",")}`), got = (await r.json().catch(() => ({}))) as { videos?: VideoNow[]; error?: string };
  // Without an answer nothing is deleted. Signed out or not connected, asking again by itself wouldn't help either.
  if (!r.ok || !got.videos) { sayTrouble(got.error ?? "YouTube couldn’t be asked just now."); return ![401, 403, 409].includes(r.status); }
  sayTrouble("");
  const now = new Map(got.videos.map((v) => [v.id, v]));
  let left = false;
  for (const s of waiting) if (await settle(s, now.get(s.videoId!))) left = true;
  return left;
}
/** Acts on what YouTube said about one recording. True when it has to be asked again. */
async function settle(s: Saved & { part: number; size: number }, now: VideoNow | undefined): Promise<boolean> {
  if (now?.state === "gone") { const times = (missing.get(s.id) ?? 0) + 1; missing.set(s.id, times); if (times < GONE_AFTER) return true; }
  missing.delete(s.id);
  if (!now || now.state === "working") return true;
  const title = youtubeTitle(s), log = (kind: LogKind, detail: string) => addRecordingLog({ recordingId: s.id, classId: s.classId, className: s.className, title, fileName: downloadName(s), size: s.size, seconds: s.seconds, kind, detail, videoId: s.videoId, lectureId: s.lectureId });
  if (now.state !== "ready") {
    await updateSavedNote(s.id, { refused: now.why || "refused", tidy: undefined });
    log("error", `YouTube didn’t take the video: ${whyRefused(now.why)} The file is still on this computer.`);
    toast.error(`YouTube didn’t take “${title}”`, { description: `${whyRefused(now.why)} The recording is still on this computer.`, duration: 30_000 });
    return false;
  }
  if (!s.tidy || !s.lectureId || !getAutoDeleteAfterUpload()) { await updateSavedNote(s.id, { accepted: true, tidy: undefined }); return false; }
  const at = { id: s.id, classId: s.classId, title, sent: s.size, total: s.size, percent: 100, videoId: s.videoId, lectureId: s.lectureId };
  setProgress(s.id, { ...at, state: "cleaning" });
  try { await deleteSaved(s); }
  // Another tab has the file open. It is tried again at the next look.
  catch { setProgress(s.id, { ...at, state: "done" }); return true; }
  setProgress(s.id, null);
  log("deleted", `Plays on YouTube, so the local file was deleted (freed ${fmtSize(s.size)})`);
  return false;
}

/** YouTube refused it, so the same file goes there once more. The lecture that is already in the class gets the new video. */
export async function uploadAgain(s: Saved & { part: number; size?: number }) {
  const fresh = { videoId: undefined, uploadUrl: undefined, refused: undefined, accepted: undefined, tidy: undefined };
  await updateSavedNote(s.id, fresh);
  setProgress(s.id, null);
  return uploadRecording({ ...s, ...fresh });
}
