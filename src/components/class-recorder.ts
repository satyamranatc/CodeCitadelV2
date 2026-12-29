"use client";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { fileOf, fmtLength, FOLDER, holdOf, inParts, NET_GRACE_MS, noteOf, pickFormat, placeIn, readSaved, recordPlan, type Hold, type RecordPlan, type Saved } from "@/lib/class-recording";
import type { WriterNews, WriterOrder } from "./class-recorder-worker";
import { SENDS_NOTHING, taste, type Call, type Own } from "./live-call";
import { dockSession, onDock, type LiveClass } from "./live-dock-store";
import { picturesOf, videoOf, type Pictures } from "./screen-codec";

/**
 * Records a live class on the Architect's own computer: the shared screen, their microphone and the sound of what they share. Students'
 * voices are never joined in. It lives outside the video call, so when a slow connection closes the call or stops the sharing, the
 * recording only waits, and goes on in the same video afterwards. It takes the screen before it is made small for the internet, so a
 * weak connection never makes the recording worse. Nothing is sent to our server.
 */
export interface Recording { /** There is a video being made, running or waiting. */ on: boolean; hold: Hold; seconds: number; saving: boolean; trouble: string }
const NONE: Recording = { on: false, hold: "share", seconds: 0, saving: false, trouble: "" };
/**
 * How long the class has its first picture to itself. Two encoders that start at the same moment were measured to hold each other up for
 * more than five seconds, on the students' side too. One after the other, neither waits.
 */
const FIRST_MS = 2500;
const SPARE = 3e9, VOICE = 128_000, PIECE_MS = 4000, /** A screen where nothing moves is still drawn this often, so the picture never falls behind the voice. */ STILL_MS = 1000;

/* What this computer has saved */
const CHANGED = "class-recordings-changed", changed = () => window.dispatchEvent(new Event(CHANGED));
/** Smaller than this there is no picture in it yet. */
const EMPTY = 10_000;
const lockOf = (id: string) => `class-recording:${id}`;
const folder = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
export const openSaved = async (s: Saved) => (await (await folder()).getFileHandle(fileOf(s))).getFile();
/** Updates fields on a finished recording's sidecar `.json` note (e.g. custom `title`, `uploadUrl`, `videoId`, `lectureId`). */
export async function updateSavedNote(id: string, patch: Partial<Pick<Saved, "title" | "uploadUrl" | "videoId" | "lectureId">>) {
  const all = await folder();
  const handle = await all.getFileHandle(noteOf(id));
  const current = readSaved(await (await handle.getFile()).text().catch(() => ""));
  if (!current) return null;
  const next: Saved = { ...current, ...patch };
  for (const k of ["title", "uploadUrl", "videoId", "lectureId"] as const) {
    if (patch[k] === undefined && k in patch) delete next[k];
  }
  const w = await handle.createWritable();
  await w.write(JSON.stringify(next));
  await w.close();
  changed();
  return next;
}
export async function deleteSaved(s: Saved) {
  const all = await folder();
  // The words go last: if the video can't be deleted, it is still in the list.
  for (const name of [fileOf(s), noteOf(s.id)]) await all.removeEntry(name).catch((e: Error) => { if (e.name !== "NotFoundError") throw e; });
  changed();
}
/** All finished recordings stored in this browser (optionally filtered to one class), newest first. */
export async function allSaved(classId?: string) {
  const busy = new Set((await navigator.locks.query()).held?.map((l) => l.name)), all: (Saved & { size: number })[] = [];
  const files = (await folder()) as unknown as AsyncIterable<[string, FileSystemFileHandle]>;
  for await (const [name, h] of files) {
    if (!name.endsWith(".json") || busy.has(lockOf(name.slice(0, -5)))) continue;
    const s = readSaved(await (await h.getFile()).text().catch(() => ""));
    if (!s || (classId && s.classId !== classId)) continue;
    const size = await openSaved(s).then((f) => f.size, () => 0); if (size > EMPTY) all.push({ ...s, size });
  }
  return inParts(all);
}
/** The finished ones of a class with their sizes, the newest first. One that is being made right now, in any tab, isn't here yet. */
export const savedOf = (classId: string) => allSaved(classId);
export const onSaved = (tell: () => void) => { window.addEventListener(CHANGED, tell); return () => window.removeEventListener(CHANGED, tell); };

/** One video, from the first shared screen until the class ends. */
class Job {
  private canvas: OffscreenCanvas; private pen: OffscreenCanvasRenderingContext2D; private out = videoOf(); private sound = new AudioContext(); private mix = this.sound.createMediaStreamDestination(); private rec: MediaRecorder; private disk: Worker;
  private own: Own = SENDS_NOTHING; private wires: { mic?: MediaStreamAudioSourceNode; noise?: MediaStreamAudioSourceNode } = {}; private from: Pictures | null = null; private last: VideoFrame | null = null; private fresh = false; private due = 0; private drawnAt = 0;
  private ran = 0; private since = 0; private tail: Promise<unknown> = Promise.resolve(); private over = false; private free!: () => void; private busy = new Promise<void>((ok) => { this.free = ok; }); private lock: Promise<unknown> = Promise.resolve(); private shut: (() => void) | null = null; private notedAt = 0; fill = true;
  constructor(readonly at: LiveClass, private plan: RecordPlan, private saved: Saved, private broke: (why: string) => void, private beat: () => void) {
    this.canvas = new OffscreenCanvas(plan.width, plan.height); this.pen = this.canvas.getContext("2d", { alpha: false })!; this.pen.imageSmoothingQuality = "high";
    this.disk = new Worker(new URL("./class-recorder-worker.ts", import.meta.url), { type: "module" });
    this.disk.onmessage = (e: MessageEvent<WriterNews>) => { const m = e.data; if ("tick" in m) this.tick(); else if ("closed" in m) this.shut?.(); else if ("failed" in m) { this.shut?.(); this.broke(m.failed); } };
    this.disk.onerror = () => { this.shut?.(); this.broke("Error"); };
    this.tell({ open: fileOf(saved), as: noteOf(saved.id), note: JSON.stringify(saved) });
    this.rec = new MediaRecorder(new MediaStream([...this.out.stream.getVideoTracks(), ...this.mix.stream.getAudioTracks()]), { mimeType: saved.type, videoBitsPerSecond: plan.bitrate, audioBitsPerSecond: VOICE,
      // Chrome gives an MP4 away piece by piece only from one whole picture to the next. Without this there is one at the start, and the class stays in memory until its end.
      videoKeyFrameIntervalDuration: PIECE_MS } as MediaRecorderOptions);
    this.rec.ondataavailable = ({ data }) => { if (data.size) this.tail = this.tail.then(() => data.arrayBuffer()).then((piece) => this.tell({ piece }, [piece]), () => {}); };
    this.rec.onerror = () => this.broke("Encoder");
    this.lock = navigator.locks.request(lockOf(saved.id), () => this.busy).catch(() => {});
  }
  private tell(o: WriterOrder, give: Transferable[] = []) { this.disk.postMessage(o, give); }
  private note(done: boolean) { this.tell({ note: JSON.stringify({ ...this.saved, seconds: Math.floor(this.seconds), done } satisfies Saved) }); }
  get seconds() { return (this.ran + (this.since ? performance.now() - this.since : 0)) / 1000; }

  /** A new screen or microphone goes into the same video. */
  use(own: Own) {
    if (own.screen !== this.own.screen) {
      this.from?.stop(); this.from = null;
      if (own.screen) { const from = this.from = picturesOf(own.screen, () => this.plan.fps); void this.watch(from); }
    }
    for (const k of ["mic", "noise"] as const) if (own[k] !== this.own[k]) {
      this.wires[k]?.disconnect(); delete this.wires[k];
      const t = own[k]; if (t && t.readyState === "live") { this.wires[k] = this.sound.createMediaStreamSource(new MediaStream([t])); this.wires[k].connect(this.mix); }
    }
    this.own = own;
  }
  private async watch(from: Pictures) {
    for (;;) {
      const f = await from.next();
      if (!f || this.over || this.from !== from) { f?.close(); return; }
      this.last?.close(); this.last = f; this.fresh = true;
      if (performance.now() >= this.due - 4) this.draw();
    }
  }
  private draw() {
    if (!this.since || !this.last) return;
    const now = performance.now(), { width, height } = this.canvas;
    if (this.fresh) {
      const p = placeIn(this.last.displayWidth, this.last.displayHeight, this.canvas, this.fill);
      if (p.width < width || p.height < height) { this.pen.fillStyle = "#101418"; this.pen.fillRect(0, 0, width, height); }
      this.pen.drawImage(this.last, p.x, p.y, p.width, p.height); this.fresh = false;
    }
    const f = new VideoFrame(this.canvas, { timestamp: Math.round(now * 1000) }); this.out.put(f); f.close();
    this.drawnAt = now; this.due = Math.max(now, this.due + 1000 / this.plan.fps);
  }
  private tick() {
    const now = performance.now(); if (!this.since || this.over) return;
    // The newest picture is never lost, also when the screen went still right after it came.
    if ((this.fresh && now >= this.due - 4) || now - this.drawnAt >= STILL_MS) this.draw();
    if (now - this.notedAt > 5000) { this.notedAt = now; this.note(false); }
    this.beat();
  }

  go() {
    if (this.since || this.over) return;
    void this.sound.resume().catch(() => {}); this.since = performance.now(); this.fresh = Boolean(this.last);
    if (this.rec.state === "inactive") this.rec.start(PIECE_MS); else this.rec.resume();
  }
  wait() {
    if (!this.since) return;
    this.ran += performance.now() - this.since; this.since = 0;
    if (this.rec.state === "recording") { this.rec.requestData(); this.rec.pause(); }
  }
  /** Closes the video properly. Gives how long it is and the final Saved metadata, or null when empty. */
  async end(): Promise<Saved | null> {
    if (this.over) return null;
    this.wait(); this.over = true; const seconds = Math.floor(this.seconds);
    if (this.rec.state !== "inactive") await new Promise<void>((ok) => { this.rec.onstop = () => ok(); setTimeout(ok, 15_000); try { this.rec.stop(); } catch { ok(); } });
    await this.tail; this.note(true); await new Promise<void>((ok) => { this.shut = ok; setTimeout(ok, 15_000); this.tell({ close: true }); });
    this.from?.stop(); this.last?.close(); this.last = null; for (const w of Object.values(this.wires)) w.disconnect(); this.out.stop(); this.disk.terminate(); void this.sound.close().catch(() => {});
    if (!seconds) await deleteSaved(this.saved).catch(() => {});
    // The list skips a video that is still locked, so it is told only once the lock is really gone.
    this.free(); await this.lock; changed();
    return seconds ? { ...this.saved, seconds, done: true } : null;
  }
}

/* The one recording this tab can make, and who wants to know about it */
let look = NONE, job: Job | null = null, now: { at: LiveClass; own: Own; call: Call["state"] } | null = null, grace: ReturnType<typeof setTimeout> | undefined, refused = "";
const ears = new Set<() => void>();
const show = (next: Partial<Recording>) => { const all = { ...look, ...next }; if ((Object.keys(all) as (keyof Recording)[]).every((k) => all[k] === look[k])) return; look = all; for (const tell of [...ears]) tell(); };
const stay = (e: BeforeUnloadEvent) => e.preventDefault();

const TROUBLE: Record<string, string> = { QuotaExceededError: "This computer’s storage is full, so the recording stopped. What was recorded until now is saved.", Browser: "This browser can’t record a class. Open it in Chrome." };
function broke(why: string) {
  // One try for each class: something that has just failed would fail again and again.
  refused = now?.at.sessionId ?? ""; const text = TROUBLE[why] ?? "The recording stopped. What was recorded until now is saved."; console.warn("[recording]", why);
  show({ trouble: text }); toast.error(text, { duration: 15_000 }); void finish();
}
const format = () => (typeof MediaRecorder === "undefined" || typeof OffscreenCanvas === "undefined" || typeof VideoFrame === "undefined" || !navigator.storage?.getDirectory ? undefined : pickFormat((t) => MediaRecorder.isTypeSupported(t)));
function begin(at: LiveClass) {
  const type = format(); if (!type) return broke("Browser");
  try { job = new Job(at, recordPlan(taste()), { id: crypto.randomUUID(), classId: at.classId, sessionId: at.sessionId, className: at.name, at: Date.now(), seconds: 0, type, done: false }, broke, () => show({ seconds: Math.floor(job?.seconds ?? 0) })); }
  catch (e) { return broke(String(e)); }
  window.addEventListener("beforeunload", stay); show({ on: true, seconds: 0, trouble: "" });
  // Asks the browser not to throw the videos away when the disk gets full, and says it early when there is little room.
  void navigator.storage.persist?.().catch(() => {});
  void navigator.storage.estimate().then(({ quota = 0, usage = 0 }) => { if (quota && quota - usage < SPARE) toast.warning("This computer has little space left for the recording. Save and delete older ones on the class’s Live class tab.", { duration: 12_000 }); }, () => {});
}
/** Looks at how things are and lets the recording run, wait or start. */
export function decide() {
  clearTimeout(grace); if (!now) return;
  const hold = holdOf({ wanted: taste().record, screen: Boolean(now.own.screen), call: now.call, online: navigator.onLine });
  if (hold && job && !look.hold && hold === "net") { grace = setTimeout(() => { job?.wait(); show({ hold }); }, NET_GRACE_MS); job.use(now.own); return; }
  if (!hold && !job && refused !== now.at.sessionId) { grace = setTimeout(() => { if (now && !job) { begin(now.at); run(""); } }, FIRST_MS); return show({ hold }); }
  run(hold);
}
function run(hold: Hold) {
  if (job && now) { job.fill = taste().fill; job.use(now.own); if (hold) job.wait(); else job.go(); }
  show({ hold });
}
async function finish() {
  clearTimeout(grace); const done = job; if (!done) return;
  job = null; show({ saving: true }); const saved = await done.end().catch(() => null);
  if (!job) window.removeEventListener("beforeunload", stay);
  show({ saving: false, ...(!job && { on: false, seconds: 0 }) });
  if (saved) {
    toast.success(`Recording saved on this computer: ${fmtLength(saved.seconds)}.`, { description: "Uploading to YouTube (Unlisted) & adding to Lectures if connected.", duration: 10_000 });
    const all = await savedOf(saved.classId).catch(() => []);
    const matched = all.find((x) => x.id === saved.id) ?? { ...saved, part: 1, size: 0 };
    void import("./youtube-uploader").then(({ recordSavedEvent, uploadRecording }) => {
      recordSavedEvent(matched);
      void uploadRecording(matched, { silentIfDisconnected: true });
    });
  }
}
if (typeof window !== "undefined") {
  window.addEventListener("online", decide); window.addEventListener("offline", decide);
  // The class has ended, or the teacher left its video for good. A call that only opens again is still the same class.
  onDock(() => { const session = dockSession(); if (now && session !== now.at.sessionId) { now = null; refused = ""; show({ hold: "share", trouble: "" }); } if (job && session !== job.at.sessionId) void finish(); });
}

/** Keeps the recorder up to date with the call, and lets the class know that it is being recorded. */
export function useClassRecording(at: LiveClass, { own, state, film }: Call) {
  const { records } = at, { screen, noise, mic } = own, { on } = useRecording();
  useEffect(() => { if (records) { now = { at, own: { screen, noise, mic }, call: state }; decide(); } }, [records, at, screen, noise, mic, state]);
  useEffect(() => () => { if (records && now?.at === at) { now = { at, own: SENDS_NOTHING, call: "off" }; decide(); } }, [records, at]);
  useEffect(() => { if (records && state === "on") film(on); }, [records, state, on, film]);
}
const listen = (tell: () => void) => { ears.add(tell); return () => { ears.delete(tell); }; };
export const useRecording = () => useSyncExternalStore(listen, () => look, () => NONE);
