"use client";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { fileOf, FOLDER, holdOf, inParts, NET_GRACE_MS, noteOf, pickFormat, placeIn, readSaved, recordPlan, toGoOn, type Hold, type RecordPlan, type Saved } from "@/lib/class-recording";
import type { WriterNews, WriterOrder } from "./class-recorder-worker";
import type { LiveState } from "@/server/live";
import { SENDS_NOTHING, taste, within, type Call, type Own } from "./live-call";
import { dockSession, onDock, RECORDS, records as recordsHere, type LiveClass } from "./live-dock-store";
import { picturesOf, videoOf, type Pictures } from "./screen-codec";

/**
 * Records a live class on the Architect's own computer: the shared screen, their microphone and the sound of what they share. Students'
 * voices are never joined in. It takes the screen before it is made small for the internet, so a weak connection never makes the
 * recording worse. Nothing is sent to our server.
 *
 * One class is one video. A slow connection, a stopped screen, a reload, a closed tab, or leaving the class and coming back only make it
 * wait. It ends when the class ends, and not before.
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
export async function updateSavedNote(id: string, patch: Partial<Omit<Saved, "id" | "classId" | "sessionId" | "type" | "at">>) {
  const all = await folder();
  const handle = await all.getFileHandle(noteOf(id));
  const current = readSaved(await (await handle.getFile()).text().catch(() => ""));
  if (!current) return null;
  const next: Saved = { ...current, ...patch };
  for (const k of ["title", "send", "uploadUrl", "videoId", "lectureId", "accepted", "refused", "tidy"] as const) if (patch[k] === undefined && k in patch) delete next[k];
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
/** Every recording in this browser, or those of one class, the newest first. One that is being written right now, in any tab, isn't here. */
export async function allSaved(classId?: string) {
  const busy = new Set((await navigator.locks.query()).held?.map((l) => l.name)), all: (Saved & { size: number })[] = [];
  const files = (await folder()) as unknown as AsyncIterable<[string, FileSystemFileHandle]>;
  for await (const [name, h] of files) {
    if (!name.endsWith(".json") || busy.has(lockOf(name.slice(0, -5)))) continue;
    const s = readSaved(await h.getFile().then((f) => f.text()).catch(() => ""));
    if (!s || (classId && s.classId !== classId)) continue;
    const size = await openSaved(s).then((f) => f.size, () => 0); if (size > EMPTY) all.push({ ...s, size });
  }
  return inParts(all);
}
export const onSaved = (tell: () => void) => { window.addEventListener(CHANGED, tell); return () => window.removeEventListener(CHANGED, tell); };

/** Every word that is written down, also of the empty and the locked ones. */
async function allNotes() {
  const all: Saved[] = [];
  for await (const [name, h] of (await folder()) as unknown as AsyncIterable<[string, FileSystemFileHandle]>) { const s = name.endsWith(".json") && readSaved(await h.getFile().then((f) => f.text()).catch(() => "")); if (s) all.push(s); }
  return all;
}

/** One video. It is written by one tab at a time, and a new tab or a reloaded page goes on in the same file. */
class Job {
  private canvas: OffscreenCanvas; private pen: OffscreenCanvasRenderingContext2D; private out = videoOf(); private sound = new AudioContext(); private mix = this.sound.createMediaStreamDestination(); private rec: MediaRecorder; private disk: Worker;
  private own: Own = SENDS_NOTHING; private wires: { mic?: MediaStreamAudioSourceNode; noise?: MediaStreamAudioSourceNode } = {}; private from: Pictures | null = null; private last: VideoFrame | null = null; private fresh = false; private due = 0; private drawnAt = 0;
  private ran = 0; private since = 0; private tail: Promise<unknown> = Promise.resolve(); private over = false; private free!: () => void; private busy = new Promise<void>((ok) => { this.free = ok; }); private lock: Promise<unknown> = Promise.resolve(); private shut: (() => void) | null = null; private notedAt = 0; private base = 0; private dead = false; private opened!: () => void; /** The file is open, and how long it is already is known. */ readonly ready = new Promise<void>((ok) => { this.opened = ok; }); fill = true;
  constructor(readonly at: LiveClass, private plan: RecordPlan, private saved: Saved, more: boolean, private broke: (why: string) => void, private beat: () => void) {
    this.canvas = new OffscreenCanvas(plan.width, plan.height); this.pen = this.canvas.getContext("2d", { alpha: false })!; this.pen.imageSmoothingQuality = "high";
    this.disk = new Worker(new URL("./class-recorder-worker.ts", import.meta.url), { type: "module" });
    this.disk.onmessage = (e: MessageEvent<WriterNews>) => { const m = e.data; if ("tick" in m) this.tick(); else if ("ready" in m) { this.base = m.ready; this.opened(); this.beat(); } else if ("closed" in m) this.shut?.(); else this.fail(m.failed); };
    this.disk.onerror = () => this.fail("Error");
    this.tell({ open: fileOf(saved), as: noteOf(saved.id), note: JSON.stringify(saved), more });
    // Some computers put sound to sleep when the headphones change. The recording would go on without a voice.
    this.sound.onstatechange = () => { if (this.since && !this.over && this.sound.state !== "running") void this.sound.resume().catch(() => {}); };
    this.rec = new MediaRecorder(new MediaStream([...this.out.stream.getVideoTracks(), ...this.mix.stream.getAudioTracks()]), { mimeType: saved.type, videoBitsPerSecond: plan.bitrate, audioBitsPerSecond: VOICE,
      // Chrome gives an MP4 away piece by piece only from one whole picture to the next. Without this there is one at the start, and the class stays in memory until its end.
      videoKeyFrameIntervalDuration: PIECE_MS } as MediaRecorderOptions);
    this.rec.ondataavailable = ({ data }) => { if (data.size) this.tail = this.tail.then(() => data.arrayBuffer()).then((piece) => this.tell({ piece }, [piece]), () => {}); };
    this.rec.onerror = () => this.broke("Encoder");
    this.lock = navigator.locks.request(lockOf(saved.id), () => this.busy).catch(() => {});
  }
  /** Nothing more can be written, so nobody waits for an answer. */
  private fail(why: string) { if (this.dead) return; this.dead = true; this.opened(); this.shut?.(); this.broke(why); }
  get id() { return this.saved.id; }
  /** The browser's encoder has started once. From then on it can wait and go on at any moment. */
  get begun() { return this.rec.state !== "inactive"; }
  private tell(o: WriterOrder, give: Transferable[] = []) { this.disk.postMessage(o, give); }
  private note(done: boolean) { this.tell({ note: JSON.stringify({ ...this.saved, seconds: Math.floor(this.seconds), done } satisfies Saved) }); }
  get seconds() { return this.base + (this.ran + (this.since ? performance.now() - this.since : 0)) / 1000; }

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
  /** Closes the file. With `last` the class is over and the video is finished. Without, somebody goes on in it. Gives the finished one, or null when it is empty. */
  async end(last: boolean): Promise<Saved | null> {
    if (this.over) return null;
    this.wait(); this.over = true; await this.ready; const seconds = Math.floor(this.seconds);
    if (this.rec.state !== "inactive") await new Promise<void>((ok) => { this.rec.onstop = () => ok(); setTimeout(ok, 15_000); try { this.rec.stop(); } catch { ok(); } });
    await this.tail; if (!this.dead) { this.note(last); await new Promise<void>((ok) => { this.shut = ok; setTimeout(ok, 15_000); this.tell({ close: true }); }); }
    this.from?.stop(); this.last?.close(); this.last = null; for (const w of Object.values(this.wires)) w.disconnect(); this.out.stop(); this.disk.terminate(); void this.sound.close().catch(() => {});
    if (!seconds && last) await deleteSaved(this.saved).catch(() => {});
    // The list skips a video that is still locked, so it is told only once the lock is really gone.
    this.free(); await Promise.race([this.lock, new Promise((ok) => setTimeout(ok, 3000))]); changed();
    return seconds && last ? { ...this.saved, seconds, done: true } : null;
  }
}

/* The one recording this tab can make, and who wants to know about it */
let look = NONE, job: Job | null = null, now: { at: LiveClass; own: Own; call: Call["state"] } | null = null, grace: ReturnType<typeof setTimeout> | undefined, /** The class it can't go on with, until something changes. */ refused = "", opening = false, met = "", tries = 0, brokeAt = 0;
/** Recordings that a new one didn't fit behind, so nothing more is added to them. */
const apart = new Set<string>();
const ears = new Set<() => void>();
const stay = (e: BeforeUnloadEvent) => e.preventDefault();
const show = (next: Partial<Recording>) => {
  const all = { ...look, ...next }; if ((Object.keys(all) as (keyof Recording)[]).every((k) => all[k] === look[k])) return;
  look = all; if (all.saving || (all.on && !all.hold)) window.addEventListener("beforeunload", stay); else window.removeEventListener("beforeunload", stay);
  for (const tell of [...ears]) tell();
};

const FULL = "QuotaExceededError", ROOM_MS = 30_000;
const TROUBLE: Record<string, string> = { [FULL]: "This computer’s storage is full, so the recording is waiting. What was recorded until now is safe. Delete something large, and it goes on by itself.", Browser: "This browser can’t record a class. Open it in Chrome." };
/** Something went wrong with the encoder or the file. It is opened again and goes on where it was. Only a full disk, or a fault that keeps coming back, makes it stop. */
function broke(why: string) {
  console.warn("[recording]", why); const session = now?.at.sessionId ?? "";
  if (why === "Differs" && job) apart.add(job.id);
  tries = Date.now() - brokeAt > 300_000 ? 1 : tries + 1; brokeAt = Date.now();
  const closed = letGo();
  if (!TROUBLE[why] && tries < 5) return void closed.then(() => setTimeout(decide, 700 * tries));
  refused = session; const text = TROUBLE[why] ?? "The recording stopped. What was recorded until now is saved."; show({ trouble: text }); toast.error(text, { duration: 15_000 });
  if (why === FULL) void waitForRoom(session);
}
async function waitForRoom(session: string) {
  for (;;) {
    await new Promise((ok) => setTimeout(ok, ROOM_MS)); if (now?.at.sessionId !== session || refused !== session) return;
    const { quota = 0, usage = 0 } = await navigator.storage.estimate().catch(() => ({}) as StorageEstimate);
    if (quota - usage > SPARE / 6) { refused = ""; show({ trouble: "" }); toast("There is space again, so the recording goes on."); return decide(); }
  }
}
const format = () => (typeof MediaRecorder === "undefined" || typeof OffscreenCanvas === "undefined" || typeof VideoFrame === "undefined" || !navigator.storage?.getDirectory ? undefined : pickFormat((t) => MediaRecorder.isTypeSupported(t)));

/** Tabs tell each other who writes. The one that is asked lets go of the file, and the class goes on in the other. */
const other = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("class-recorder");
if (other) other.onmessage = (e: MessageEvent<{ give?: string }>) => { if (job && e.data.give === job.id) void letGo(); };

/** What this class was recorded into before the page was reloaded, or left. */
async function before(at: LiveClass, type: string) { return toGoOn((await allNotes().catch(() => [])).filter((s) => !apart.has(s.id)), at.sessionId, type); }
/** Opens the file. With `only` nothing new is begun: it is there when an earlier part of the class is, and waits for the screen. */
async function open(at: LiveClass, only: boolean) {
  if (opening || job) return;
  const type = format(); if (!type) { if (!only) broke("Browser"); return; }
  opening = true;
  try {
    const was = await before(at, type); if (job || (only && !was) || now?.at.sessionId !== at.sessionId) return;
    if (was) other?.postMessage({ give: was.id });
    const plan = was?.plan ?? recordPlan(taste()), saved: Saved = was ?? { id: crypto.randomUUID(), classId: at.classId, sessionId: at.sessionId, className: at.name, at: Date.now(), seconds: 0, type, done: false, plan };
    const made = job = new Job(at, plan, { ...saved, plan }, Boolean(was), broke, () => { if (job === made) show({ seconds: Math.floor(made.seconds) }); });
    try { localStorage.setItem(RECORDS, "1"); } catch { /* It is only found a little later. */ }
    show({ on: true, hold: "share", seconds: Math.floor(was?.seconds ?? 0), trouble: "" });
  } catch (e) { broke(String(e)); } finally { opening = false; }
  if (only) return;
  // Asks the browser not to throw the videos away when the disk gets full, and says it early when there is little room.
  void navigator.storage.persist?.().catch(() => {});
  void navigator.storage.estimate().then(({ quota = 0, usage = 0 }) => { if (quota && quota - usage < SPARE) toast.warning("This computer has little space left for the recording. Save and delete older ones on the class’s Live class tab.", { duration: 12_000 }); }, () => {});
}
const holdNow = (): Hold => (now ? holdOf({ wanted: taste().record, screen: Boolean(now.own.screen), call: now.call, online: navigator.onLine }) : "share");
/** Looks at how things are and lets the recording run, wait or start. */
export function decide() {
  clearTimeout(grace); if (!now) return;
  const hold = holdNow();
  if (hold && job && !look.hold && hold === "net") { grace = setTimeout(() => { job?.wait(); show({ hold }); }, NET_GRACE_MS); job.use(now.own); return; }
  if (!hold && !job?.begun) {
    if (refused === now.at.sessionId) return;
    grace = setTimeout(() => void (async () => { if (now && !job) await open(now.at, false); if (now && !holdNow()) run(""); })(), FIRST_MS); return job ? undefined : show({ hold });
  }
  run(hold);
}
function run(hold: Hold) {
  if (job && now?.at.sessionId === job.at.sessionId) { job.fill = taste().fill; job.use(now.own); if (hold) job.wait(); else job.go(); }
  show({ hold });
}
/** Closes the file without finishing the video. Another tab, or this one in a moment, goes on in it. */
async function letGo() {
  clearTimeout(grace); const was = job; if (!was) return;
  job = null; show({ on: false, saving: true }); await was.end(false).catch(() => null);
  show({ saving: false, ...(!job && { hold: "share" }) }); lookSoon();
}
/** The class is over. */
async function finish() {
  clearTimeout(grace); const done = job; if (!done) return;
  job = null; show({ on: false, saving: true }); const saved = await done.end(true).catch(() => null);
  show({ saving: false, ...(!job && { seconds: 0, hold: "share" }) }); if (saved) await finished(saved);
}
async function finished(saved: Saved) {
  const all = await allSaved(saved.classId).catch(() => []), one = all.find((x) => x.id === saved.id) ?? { ...saved, part: 1, size: 0 };
  const { queueUploadPrompt, recordSavedEvent } = await import("./youtube-uploader"); recordSavedEvent(one); queueUploadPrompt(one);
}

/* Has the class ended? Only the server knows: a closed video, a lost connection or a reload says nothing about it. */
async function isOver({ classId, sessionId }: Pick<Saved, "classId" | "sessionId">) {
  const r = await fetch(`/api/live/${classId}`, { signal: within(8000) }).catch(() => null);
  // The class itself was deleted. Without an answer, or signed out, it isn't known, and then nothing is finished.
  if (r?.status === 404) return true;
  const s = r?.ok ? ((await r.json().catch(() => null)) as LiveState | null) : null;
  return s ? !s.live || s.id !== sessionId : false;
}
/** Cuts off what was half written and gives how long the video is, or -1 when nobody can tell. */
const mend = (s: Saved) => new Promise<number>((ok, no) => {
  if (!s.type.startsWith("video/mp4")) return ok(-1);
  const w = new Worker(new URL("./class-recorder-worker.ts", import.meta.url), { type: "module" }), end = (f: () => void) => { w.terminate(); f(); };
  w.onmessage = (e: MessageEvent<WriterNews>) => { const m = e.data; if ("closed" in m) end(() => ok(m.closed)); else if ("failed" in m) end(() => no(new Error(m.failed))); };
  w.onerror = () => end(() => no(new Error("Error"))); w.postMessage({ mend: fileOf(s) } satisfies WriterOrder);
});
/** Finishes a recording that nobody is writing any more, for instance because the browser was closed before the class ended. */
export async function finishSaved(s: Saved) {
  await navigator.locks.request(lockOf(s.id), { ifAvailable: true }, async (lock) => {
    if (!lock) return;
    // Nothing was ever shared in it.
    if ((await openSaved(s).then((f) => f.size, () => 0)) <= EMPTY) return deleteSaved(s);
    const seconds = await mend(s); await updateSavedNote(s.id, { done: true, ...(seconds >= 0 && { seconds: Math.floor(seconds) }) });
  });
  const done = (await allSaved(s.classId)).find((x) => x.id === s.id && x.done); if (done) await finished(done);
}
let looking: ReturnType<typeof setTimeout> | undefined, busy = false, looks = 0;
/** Often at first, because a class that was just left has often just ended. */
const lookSoon = (ms = looks++ < 6 ? 15_000 : 60_000) => { clearTimeout(looking); looking = setTimeout(() => void lookAfter(), ms); };
/** Looks after recordings whose class isn't open here: once the class is over they are finished, until then they wait. */
export async function lookAfter() {
  if (busy) return; busy = true; clearTimeout(looking); let left = false;
  try {
    const mine = job; if (mine && dockSession() !== mine.at.sessionId) { if (await isOver(mine.at)) { if (job === mine && dockSession() !== mine.at.sessionId) await finish(); } else left = true; }
    for (const s of await allNotes()) if (!s.done && s.id !== job?.id && s.sessionId !== dockSession()) { if (await isOver(s)) await finishSaved(s).catch(() => {}); else left = true; }
  } catch { /* The list couldn't be read. It is tried again when there is a reason to. */ } finally { busy = false; }
  if (left) lookSoon(); else looks = 0;
}
if (typeof window !== "undefined") {
  window.addEventListener("online", () => { decide(); lookSoon(1500); }); window.addEventListener("offline", decide);
  let was = "";
  onDock(() => {
    const session = dockSession(); if (session === was) return; was = session;
    if (now && session !== now.at.sessionId) { now = null; refused = met = ""; tries = 0; show({ trouble: "" }); }
    if (job && session !== job.at.sessionId) { clearTimeout(grace); if (session) /* One tab makes one recording. */ void letGo(); else { job.wait(); show({ hold: "share" }); } }
    // The class has ended, or its video was only closed. The server knows which.
    if (!session && recordsHere()) { looks = 0; void lookAfter(); }
  });
  if (recordsHere()) lookSoon(4000);
}

/** Keeps the recorder up to date with the call, and lets the class know that it is being recorded. */
export function useClassRecording(at: LiveClass, { own, state, film }: Call) {
  const { records } = at, { screen, noise, mic } = own, { on } = useRecording();
  useEffect(() => {
    if (!records) return;
    now = { at, own: { screen, noise, mic }, call: state };
    // Back after a reload: the class shows at once that its recording is waiting, and for what.
    if (met !== at.sessionId) { met = at.sessionId; void open(at, true).then(() => decide()); }
    decide();
  }, [records, at, screen, noise, mic, state]);
  useEffect(() => () => { if (records && now?.at === at) { now = { at, own: SENDS_NOTHING, call: "off" }; decide(); } }, [records, at]);
  useEffect(() => { if (records && state === "on") film(on); }, [records, state, on, film]);
}
const listen = (tell: () => void) => { ears.add(tell); return () => { ears.delete(tell); }; };
export const useRecording = () => useSyncExternalStore(listen, () => look, () => NONE);
