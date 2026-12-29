"use client";
import { cut, joiner, readShow, type directPlan, type Show } from "@/lib/live-direct";
import type { Picture } from "./live-call";

type Plan = ReturnType<typeof directPlan>;
interface Processor { readable: ReadableStream<VideoFrame> }
const processor = () => (globalThis as { MediaStreamTrackProcessor?: new (o: { track: MediaStreamTrack }) => Processor }).MediaStreamTrackProcessor;
/** Any laptop browser of the last two years. Phones can't share their screen from a website, whichever browser they use. Watching works everywhere. */
export const canSendScreen = () => Boolean(typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined" && navigator.mediaDevices?.getDisplayMedia);

export interface Pictures { next: () => Promise<VideoFrame | null>; stop: () => void }
/** Chrome and Edge hand over each picture of a screen, even while the class's tab is behind other windows. */
function handed(track: MediaStreamTrack, Maker: NonNullable<ReturnType<typeof processor>>): Pictures {
  const reader = new Maker({ track }).readable.getReader();
  return { next: () => reader.read().then((r) => r.value ?? null, () => null), stop: () => void reader.cancel().catch(() => {}) };
}
/**
 * Safari and Firefox don't, so there the screen plays in a hidden video and is looked at several times a second. The clock runs in a
 * worker, because a page behind other windows gets a very slow one. Behind other windows the pictures come more slowly, but they come.
 */
function looked(track: MediaStreamTrack, fps: () => number): Pictures {
  const video = document.createElement("video"), url = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),30)"], { type: "text/javascript" })), clock = new Worker(url);
  let due = 0, count = -1, over = false, give: ((f: VideoFrame | null) => void) | null = null;
  URL.revokeObjectURL(url); video.muted = true; video.playsInline = true; video.srcObject = new MediaStream([track]);
  Object.assign(video.style, { position: "fixed", width: "2px", height: "2px", opacity: "0.01", pointerEvents: "none", left: "0", bottom: "0" }); document.body.append(video); void video.play().catch(() => {});
  clock.onmessage = () => {
    const now = performance.now(); if (!give || now < due || video.readyState < 2 || !video.videoWidth) return;
    // A screen where nothing moves needs no work. Out of sight a browser may stop counting, so there every look is taken.
    const shown = video.getVideoPlaybackQuality?.().totalVideoFrames ?? -1; if (!document.hidden && shown >= 0 && shown === count) return;
    try { const f = new VideoFrame(video, { timestamp: Math.round(now * 1000) }), to = give; count = shown; due = now + 1000 / (document.hidden ? Math.min(4, fps()) : fps()); give = null; to(f); } catch { /* The next look works. */ }
  };
  return { next: () => new Promise((ok) => { if (over) ok(null); else give = ok; }), stop: () => { over = true; clock.terminate(); video.srcObject = null; video.remove(); give?.(null); give = null; } };
}

/** Every picture of a shared screen, by whichever way this browser has. */
export const picturesOf = (track: MediaStreamTrack, fps: () => number): Pictures => { const Maker = processor(); return Maker ? handed(track, Maker) : looked(track, fps); };
/** The other way round: pictures go in, and a video comes out that can be shown or recorded. */
export function videoOf(): { stream: MediaStream; put: (f: VideoFrame) => void; stop: () => void } {
  const Maker = (globalThis as { MediaStreamTrackGenerator?: new (o: { kind: "video" }) => MediaStreamTrack & { writable: WritableStream<VideoFrame> } }).MediaStreamTrackGenerator;
  if (Maker) {
    const track = new Maker({ kind: "video" }), w = track.writable.getWriter();
    return { stream: new MediaStream([track]), put: (f) => void w.write(f.clone()).catch(() => {}), stop: () => { void w.close().catch(() => {}); track.stop(); } };
  }
  const c = document.createElement("canvas"), pen = c.getContext("2d", { alpha: false }), stream = c.captureStream();
  return { stream, put: (f) => { if (c.width !== f.displayWidth || c.height !== f.displayHeight) { c.width = f.displayWidth; c.height = f.displayHeight; } pen?.drawImage(f, 0, 0); }, stop: () => stream.getTracks().forEach((t) => t.stop()) };
}

/** Whether a whole display is shared, and not one window or tab. Safari and Firefox may not say. */
export const wholeScreen = (t?: MediaStreamTrack) => (t?.getSettings() as { displaySurface?: string } | undefined)?.displaySurface === "monitor";
export const streamPicture = (stream: MediaStream): Picture => ({ sid: stream.id, whole: wholeScreen(stream.getVideoTracks()[0]), attach: (el) => { el.srcObject = stream; void el.play().catch(() => {}); }, detach: (el) => { el.srcObject = null; } });

/** Every Mac and nearly every Windows laptop has a chip for the first, which costs almost nothing. The rest is for those that don't. */
const CODECS: [string, HardwareAcceleration][] = [["avc1.640033", "prefer-hardware"], ["avc1.640033", "no-preference"], ["vp8", "no-preference"]];
/** After the screen stops moving, its last picture is sent a few more times, because that is when the encoder can afford to make it sharp. */
const STILL_MS = 220, SHARPEN = 3, KEY_GAP_MS = 1500;

let warmed = false;
/**
 * A laptop's encoder can take five seconds to wake up the first time, and the class would look at a black screen meanwhile. So it is
 * woken with one empty picture when the teacher comes in, long before they share.
 */
export async function wakeEncoder() {
  if (warmed || !canSendScreen()) return;
  warmed = true;
  try {
    const [codec, hardwareAcceleration] = CODECS[0]!, config: VideoEncoderConfig = { codec, width: 1280, height: 720, framerate: 15, bitrate: 1_000_000, latencyMode: "realtime", hardwareAcceleration, avc: { format: "annexb" } };
    if (!(await VideoEncoder.isConfigSupported(config)).supported) return;
    const enc = new VideoEncoder({ output: () => {}, error: () => {} }), f = new VideoFrame(new Uint8Array(1280 * 720 * 4), { format: "RGBX", codedWidth: 1280, codedHeight: 720, timestamp: 0 });
    enc.configure(config); enc.encode(f, { keyFrame: true }); f.close();
    await enc.flush().catch(() => {}); if (enc.state !== "closed") enc.close();
  } catch { /* It wakes up at the first share, as before. */ }
}

/** Turns the shared screen into one stream of small pictures, whoever is watching. */
export class ScreenSender {
  private enc: VideoEncoder | null = null; private from: Pictures | null = null; private last: VideoFrame | null = null;
  private codec = 0; private size = ""; private wantKey = true; private keyAt = 0; private due = 0; private timer: ReturnType<typeof setTimeout> | undefined; private left = 0; private time = 0; private closed = false; private setting = false; private worked = false; private ever = false;
  show: Show | null = null;
  constructor(readonly track: MediaStreamTrack, private plan: Plan, private out: { show: (s: Show) => void; piece: (all: Uint8Array<ArrayBuffer>[], key: boolean) => void; broke: () => void }) { void this.run(); }

  private async run() {
    this.from = picturesOf(this.track, () => this.plan.fps);
    for (;;) {
      const value = await this.from.next();
      if (!value || this.closed) { value?.close(); return; }
      const now = performance.now();
      this.last?.close(); this.last = value; this.left = SHARPEN;
      // A screen can change 60 times a second. Only as many as were planned are worth sending; the newest is never lost, it goes out below.
      if (now >= this.due - 4) { this.due = Math.max(now, this.due + 1000 / this.plan.fps); await this.send(); this.wait(STILL_MS); } else this.wait(this.due - now);
    }
  }
  private wait(ms: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.closed || !this.last || this.left <= 0) return; this.left--; this.due = performance.now() + 1000 / this.plan.fps; void this.send().then(() => this.wait(STILL_MS)); }, ms);
  }
  /** Makes the encoder fit the picture. A shared window can change its size at any time. */
  private async fit(f: VideoFrame) {
    const by = Math.min(1, this.plan.width / f.displayWidth, this.plan.height / f.displayHeight), w = Math.max(2, Math.round(f.displayWidth * by) & ~1), h = Math.max(2, Math.round(f.displayHeight * by) & ~1), size = `${w}x${h}@${this.plan.bitrate}`;
    if (this.enc?.state === "configured" && size === this.size) return true;
    for (; this.codec < CODECS.length; this.codec++) {
      const [codec, hardwareAcceleration] = CODECS[this.codec]!;
      const config: VideoEncoderConfig = { codec, width: w, height: h, framerate: this.plan.fps, bitrate: this.plan.bitrate, latencyMode: "realtime", hardwareAcceleration, ...(codec.startsWith("avc1") && { avc: { format: "annexb" } }) };
      if (!(await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) continue;
      if (this.closed) return false;
      if (this.enc?.state !== "configured") this.enc = new VideoEncoder({ output: (k) => { this.worked = this.ever = true; const b = new Uint8Array(k.byteLength); k.copyTo(b); this.out.piece(cut(b, k.type === "key"), k.type === "key"); }, error: (e) => {
        // Chrome takes an encoder back when a screen behind other windows hasn't moved for a minute. There is nothing wrong with it, so the same one is opened again.
        if (e.name !== "QuotaExceededError" && !this.worked) this.codec++;
        this.enc = null; this.size = ""; this.worked = false; this.wantKey = true; this.left = SHARPEN; this.wait(50);
      } });
      this.enc.configure(config); this.size = size; this.wantKey = true;
      const show = { codec, w, h };
      if (JSON.stringify(show) !== JSON.stringify(this.show)) { this.show = show; this.out.show(show); }
      return true;
    }
    // It has worked on this computer, so it will again: a share only ends when the teacher ends it.
    if (this.ever) { this.codec = 0; this.left = SHARPEN; this.wait(1000); } else this.out.broke();
    return false;
  }
  private async send() {
    if (this.setting || !this.last || this.closed) return;
    this.setting = true;
    try {
      if (!(await this.fit(this.last)) || !this.last || !this.enc || this.enc.encodeQueueSize > 2) return;
      this.time = Math.max(this.time + 1, Math.round(performance.now() * 1000));
      const f = new VideoFrame(this.last, { timestamp: this.time }), keyFrame = this.wantKey;
      if (keyFrame) { this.wantKey = false; this.keyAt = performance.now(); }
      this.enc.encode(f, { keyFrame }); f.close();
    } catch { this.size = ""; } finally { this.setting = false; }
  }
  /** Somebody can't use what comes next without a whole picture. Several asking together get the same one. */
  key() {
    if (this.wantKey) return;
    this.wantKey = true; this.left = Math.max(1, this.left);
    this.wait(Math.max(0, this.keyAt + KEY_GAP_MS - performance.now()));
  }
  use(plan: Plan) { this.plan = plan; this.left = SHARPEN; this.wait(0); }
  close() { this.closed = true; clearTimeout(this.timer); this.from?.stop(); this.last?.close(); this.last = null; if (this.enc?.state !== "closed") this.enc?.close(); this.track.stop(); }
}

/** The other end: pieces in, a picture out. */
export class ScreenReceiver {
  private dec: VideoDecoder | null = null; private join = joiner(); private ready = false; private last: VideoFrame | null = null; private put: (f: VideoFrame) => void; private n = 0; private stop: () => void;
  readonly picture: Picture; show: Exclude<Show, { off: true }> | null = null;
  constructor(private lost: () => void) {
    const { stream, put, stop } = videoOf(); this.put = put; this.stop = stop;
    const plain = streamPicture(stream);
    // A screen where nothing moves sends nothing, so a video that has just been placed is given the last picture again.
    this.picture = { ...plain, attach: (el) => { plain.attach(el); for (const ms of [60, 400]) setTimeout(() => { if (this.last) this.put(this.last); }, ms); } };
  }
  /** Returns whether a screen is being shown now. */
  text(raw: unknown) {
    const s = readShow(raw); if (!s) return Boolean(this.show);
    this.ready = false; this.join = joiner();
    if ("off" in s) { this.show = null; this.last?.close(); this.last = null; return false; }
    this.show = s; this.open(); return true;
  }
  private open() {
    if (this.dec && this.dec.state !== "closed") this.dec.close();
    this.dec = null; if (!this.show || typeof VideoDecoder === "undefined") return;
    const dec = new VideoDecoder({ output: (f) => { this.last?.close(); this.last = f; this.put(f); }, error: () => { this.ready = false; if (this.dec === dec) { this.open(); this.lost(); } } });
    try { dec.configure({ codec: this.show.codec, codedWidth: this.show.w, codedHeight: this.show.h, optimizeForLatency: true }); this.dec = dec; } catch { /* This browser can't show it; the page says so. */ }
  }
  piece(raw: ArrayBuffer) {
    const got = this.join(raw); if (!got || !this.dec) return;
    // A device that can't keep up skips to the next whole picture instead of falling further behind the voice.
    if (this.dec.decodeQueueSize > 20) { this.ready = false; this.lost(); return; }
    if (!got.key && !this.ready) return;
    this.ready = true;
    try { this.dec.decode(new EncodedVideoChunk({ type: got.key ? "key" : "delta", timestamp: ++this.n, data: got.data })); } catch { this.ready = false; this.lost(); }
  }
  close() { if (this.dec && this.dec.state !== "closed") this.dec.close(); this.dec = null; this.last?.close(); this.last = null; this.stop(); }
}
export const canWatch = () => typeof RTCPeerConnection !== "undefined" && typeof VideoDecoder !== "undefined";
