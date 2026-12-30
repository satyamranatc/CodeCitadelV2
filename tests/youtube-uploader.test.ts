import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type Saved, toSend } from "@/lib/class-recording";

/** A computer with recordings, our own server, and YouTube. Each can be made to fail. */
const w = vi.hoisted(() => ({ files: new Map<string, Record<string, unknown>>(), lost: new Set<string>(), lectures: [] as string[], publish: "ok" as "ok" | "offline" | "gone" | "old", told: [] as string[] }));
vi.mock("next/navigation", () => ({ unstable_isUnrecognizedActionError: (e: Error) => e.message === "old page" }));
vi.mock("sonner", () => ({ toast: { success: (t: string) => w.told.push(t), error: (t: string) => w.told.push(t), warning: () => {} } }));
vi.mock("@/server/actions/youtube", () => ({ publishRecordedLecture: async (x: { videoId: string }) => {
  if (w.publish === "offline") throw new TypeError("Failed to fetch"); if (w.publish === "old") throw new Error("old page"); if (w.publish === "gone") return { ok: false, message: "Class not found." };
  if (!w.lectures.includes(x.videoId)) w.lectures.push(x.videoId); return { ok: true, data: { lectureId: "a".repeat(24) } };
} }));
const SIZE = 20 * 1024 * 1024 + 7;
vi.mock("@/components/class-recorder", () => ({
  allSaved: async () => [...w.files.values()].map((s) => ({ ...s, part: 1, size: SIZE })),
  openSaved: async (s: { id: string }) => { if (w.lost.has(s.id)) throw new Error("NotFoundError"); return new File([new Uint8Array(SIZE)], "class.mp4"); },
  deleteSaved: async (s: { id: string }) => void w.files.delete(s.id),
  updateSavedNote: async (id: string, patch: Record<string, unknown>) => { const now = { ...w.files.get(id), ...patch }; for (const k of Object.keys(patch)) if (patch[k] === undefined) delete now[k]; w.files.set(id, now); return now; },
}));
/** Opened anew for each test, like a page. */
let { pauseUpload, sendWaiting, uploadRecording } = await import("@/components/youtube-uploader");

const URL1 = "https://www.googleapis.com/upload/youtube/v3/videos?id=";
let server: { status: number; body: object } | null, line: "ok" | "down", got: Map<string, number>, videos: number, most: number, busy: number, asked: number;
const one = (id: string, more: Partial<Saved> = {}): Saved => ({ id, classId: "c".repeat(24), sessionId: `s-${id}`, className: "SQL", at: 1_767_000_000_000, seconds: 3600, type: "video/mp4", done: true, ...more });
const put = (...all: Saved[]) => { for (const s of all) w.files.set(s.id, { ...s }); }, note = (id = "r1") => w.files.get(id) as unknown as Saved | undefined, up = (id = "r1") => uploadRecording({ ...note(id)!, part: 1, size: SIZE });
beforeEach(async () => {
  vi.resetModules(); ({ pauseUpload, sendWaiting, uploadRecording } = await import("@/components/youtube-uploader"));
  vi.useFakeTimers(); w.files.clear(); w.lost.clear(); w.lectures = []; w.publish = "ok"; w.told = []; server = null; line = "ok"; got = new Map(); videos = most = busy = asked = 0;
  const kept = new Map<string, string>(); vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} }); vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }); vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("fetch", async (url: string, init: { headers: Record<string, string> }) => {
    if (line === "down") throw new TypeError("Failed to fetch");
    if (url === "/api/integrations/youtube/upload") { asked++; if (server) return Response.json(server.body, { status: server.status }); const u = `${URL1}${got.size + 1}`; got.set(u, 0); return Response.json({ uploadUrl: u }); }
    if (!url.startsWith(URL1)) return Response.json({ videos: [] });
    busy++; most = Math.max(most, busy); await new Promise((ok) => setTimeout(ok, 5000)); busy--;
    if (!got.has(url)) return new Response("", { status: 404 });
    const m = init.headers["Content-Range"]!.match(/bytes (?:(\d+)-(\d+)|\*)\/(\d+)/)!, had = got.get(url)!, total = Number(m[3]);
    if (m[1] !== undefined) { if (Number(m[1]) !== had) return new Response("", { status: 400 }); got.set(url, Number(m[2]) + 1); if (Number(m[2]) + 1 === total) videos++; }
    const now = got.get(url)!; return now === total ? Response.json({ id: `video-${url.slice(URL1.length)}00` }) : new Response(null, { status: 308 as 200, headers: now ? { range: `bytes=0-${now - 1}` } : {} });
  });
  // Node doesn't let a test make an answer with 308 in it, and a browser does.
  const Real = Response; vi.stubGlobal("Response", class extends Real { constructor(b: BodyInit | null, i: ResponseInit = {}) { super(b, i.status === 308 ? { ...i, status: 200 } : i); if (i.status === 308) { Object.defineProperty(this, "status", { value: 308 }); Object.defineProperty(this, "ok", { value: false }); } } });
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const run = async <T,>(p: Promise<T>, ms = 60 * 60_000) => { let v: T | "still going" = "still going"; void p.then((x) => { v = x; }); await vi.advanceTimersByTimeAsync(ms); return v; };

test("a recording goes to YouTube and into Lectures, and then nothing is left to do", async () => {
  put(one("r1")); expect(await run(up())).toBe("video-100"); expect(note()).toMatchObject({ videoId: "video-100", lectureId: "a".repeat(24), tidy: true }); expect(note()!.send).toBeUndefined(); expect(note()!.uploadUrl).toBeUndefined(); expect(toSend(note()!)).toBe(false);
});
test("the wish to upload is written down first, so a closed browser goes on with it", async () => {
  put(one("r1")); void up(); await vi.advanceTimersByTimeAsync(6000); expect(note()).toMatchObject({ send: true, uploadUrl: `${URL1}1` }); expect(toSend(note()!)).toBe(true);
});
test("after the browser was closed it goes on by itself, from where it was", async () => {
  put(one("r1", { send: true, uploadUrl: `${URL1}9` })); got.set(`${URL1}9`, 8 * 1024 * 1024); await run(sendWaiting()); expect(note()).toMatchObject({ videoId: "video-900" }); expect(asked).toBe(0); expect(w.lectures).toEqual(["video-900"]);
});
test("only what somebody asked for goes on: not a paused one, a refused one, or a class that isn't over", async () => {
  put(one("r1", { uploadUrl: `${URL1}9` }), one("r2", { send: true, refused: "length" }), one("r3", { send: true, done: false })); await run(sendWaiting()); expect(asked + videos).toBe(0);
});
test("several go one after another, never together", async () => {
  put(one("r1"), one("r2"), one("r3")); expect(await run(Promise.all([up("r1"), up("r2"), up("r3")]))).toHaveLength(3); expect(videos).toBe(3); expect(most).toBe(1);
});
test("asked for twice at once, it makes one video and one lecture", async () => {
  put(one("r1")); expect(await run(Promise.all([up(), up()]))).toEqual(["video-100", null]); expect(videos).toBe(1); expect(w.lectures).toHaveLength(1);
});
test("a lecture that couldn't be saved is tried again until it is, without a second video", async () => {
  put(one("r1")); w.publish = "offline"; const p = up(); await vi.advanceTimersByTimeAsync(5 * 60_000); expect(note()).toMatchObject({ videoId: "video-100", send: true }); w.publish = "ok"; expect(await run(p)).toBe("video-100"); expect(videos).toBe(1); expect(w.lectures).toEqual(["video-100"]);
});
test("no internet for hours only makes it later", async () => {
  put(one("r1")); const p = up(); await vi.advanceTimersByTimeAsync(7000); line = "down"; await vi.advanceTimersByTimeAsync(5 * 3600_000); expect(note()!.videoId).toBeUndefined(); expect(w.told).toEqual([]); line = "ok"; expect(await run(p)).toBe("video-100"); expect(asked).toBe(1);
});
test("paused by a person, it stays paused and keeps its place", async () => {
  put(one("r1")); const p = up(); await vi.advanceTimersByTimeAsync(7000); pauseUpload("r1"); expect(await run(p, 6000)).toBeNull(); expect(note()!.send).toBeUndefined(); expect(note()!.uploadUrl).toBe(`${URL1}1`); await run(sendWaiting()); expect(videos).toBe(0); expect(await run(up())).toBe("video-100"); expect(asked).toBe(1);
});
test("the day's limit is tried again every hour, and told once", async () => {
  put(one("r1")); server = { status: 429, body: { trouble: "quota", error: "x" } }; expect(await run(up(), 60_000)).toBeNull(); expect(note()!.send).toBe(true); expect(w.told).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(3 * 3600_000); expect(asked).toBeGreaterThanOrEqual(3); expect(w.told).toHaveLength(1); server = null; await vi.advanceTimersByTimeAsync(2 * 3600_000); expect(note()!.videoId).toBe("video-100");
});
test("an expired connection or being signed out waits for the person, and then goes on by itself", async () => {
  for (const [status, body] of [[401, { trouble: "key", error: "Expired" }], [409, { trouble: "channel", error: "Not connected" }], [401, { error: "Sign in" }]] as const) { put(one("r1")); server = { status, body }; expect(await run(up())).toBeNull(); expect(toSend(note()!)).toBe(true); server = null; await run(sendWaiting()); expect(note()!.videoId).toBeDefined(); }
});
test("trouble at Google or on our server is only tried again", async () => {
  put(one("r1")); server = { status: 502, body: { trouble: "google", error: "x" } }; const p = up(); await vi.advanceTimersByTimeAsync(10 * 60_000); expect(w.told).toEqual([]); server = null; expect(await run(p)).toBe("video-100");
});
test("a deleted class or a lost file ends it, with a reason, and never by itself again", async () => {
  put(one("r1")); server = { status: 404, body: { error: "Class not found." } }; expect(await run(up())).toBeNull(); expect(note()!.send).toBeUndefined(); expect(w.told).toHaveLength(1);
  server = null; put(one("r2")); w.lost.add("r2"); expect(await run(up("r2"))).toBeNull(); expect(note("r2")!.send).toBeUndefined();
  put(one("r3")); w.publish = "gone"; expect(await run(up("r3"))).toBeNull(); expect(note("r3")).toMatchObject({ videoId: expect.any(String) });
});
test("a page from before an update says so and goes on after a refresh", async () => {
  put(one("r1")); w.publish = "old"; expect(await run(up())).toBeNull(); expect(toSend(note()!)).toBe(true); w.publish = "ok"; await run(sendWaiting()); expect(videos).toBe(1); expect(w.lectures).toEqual(["video-100"]);
});
