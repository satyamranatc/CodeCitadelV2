import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readSaved, type Saved, unsure, type VideoNow } from "@/lib/class-recording";

/** A small computer: the recordings on it, and what happens to them. */
const disk = vi.hoisted(() => ({ files: new Map<string, Saved>(), locked: false, published: [] as Record<string, unknown>[] }));
vi.mock("sonner", () => ({ toast: { success: () => {}, error: () => {}, warning: () => {} } }));
vi.mock("next/navigation", () => ({ unstable_isUnrecognizedActionError: () => false }));
vi.mock("@/server/actions/youtube", () => ({ publishRecordedLecture: async (x: Record<string, unknown>) => { disk.published.push(x); return { ok: true, data: { lectureId: x.lectureId ?? "a".repeat(24) } }; } }));
vi.mock("@/components/class-recorder", () => ({
  allSaved: async () => [...disk.files.values()].map((s) => ({ ...s, part: 1, size: 50_000 })),
  openSaved: async () => new File([new Uint8Array(50_000)], "class.mp4"),
  deleteSaved: async (s: Saved) => { if (disk.locked) throw new Error("open in another tab"); disk.files.delete(s.id); },
  updateSavedNote: async (id: string, patch: Partial<Saved>) => { const now = { ...disk.files.get(id)!, ...patch }; for (const k of Object.keys(patch) as (keyof Saved)[]) if (patch[k] === undefined) delete now[k]; disk.files.set(id, now); return now; },
}));
const { checkUploaded, setAutoDeleteAfterUpload, uploadAgain, uploadRecording } = await import("@/components/youtube-uploader");

let youtube: (() => VideoNow["state"] | "down" | "expired") = () => "working", why = "", asked = 0;
const made: Saved = { id: "r1", classId: "c".repeat(24), sessionId: "s", className: "SQL", at: 1_767_000_000_000, seconds: 3600, type: "video/mp4", done: true };
const here = () => disk.files.get("r1");
beforeEach(() => {
  vi.useFakeTimers(); disk.files.clear(); disk.files.set("r1", made); disk.locked = false; disk.published = []; youtube = () => "working"; why = ""; asked = 0;
  const kept = new Map<string, string>(); vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} }); vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }); vi.stubGlobal("navigator", {});
  let n = 0;
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/integrations/youtube/upload") return Response.json({ uploadUrl: "https://www.googleapis.com/upload/youtube/v3/videos?id=1" });
    if (url.startsWith("https://www.googleapis.com/")) return Response.json({ id: `video-${++n}` });
    asked++; const state = youtube(), ids = new URL(url, "https://site.example").searchParams.get("ids")!.split(",");
    if (state === "down") throw new TypeError("offline");
    return state === "expired" ? Response.json({ error: "Your YouTube connection expired." }, { status: 409 }) : Response.json({ videos: ids.map((id) => ({ id, state, why })) });
  });
  setAutoDeleteAfterUpload(true);
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const upload = () => uploadRecording({ ...here()!, part: 1 });

test("the file is still there right after the upload, and goes only when YouTube says that the video plays", async () => {
  expect(await upload()).toBe("video-1"); expect(here()).toMatchObject({ videoId: "video-1", lectureId: "a".repeat(24), tidy: true });
  for (let i = 0; i < 20; i++) expect(await checkUploaded()).toBe(true);
  expect(here()).toBeDefined();
  youtube = () => "ready"; expect(await checkUploaded()).toBe(false); expect(here()).toBeUndefined();
});
test("it looks again by itself while the page stays open", async () => {
  await upload(); let n = 0; youtube = () => (++n < 4 ? "working" : "ready");
  await vi.advanceTimersByTimeAsync(29_000); expect(asked).toBe(0);
  await vi.advanceTimersByTimeAsync(10 * 60_000); expect(asked).toBe(4); expect(here()).toBeUndefined();
});
test("a refused video keeps its file, and uploading it again mends the lecture that is already there", async () => {
  await upload(); youtube = () => "refused"; why = "length"; expect(await checkUploaded()).toBe(false);
  expect(here()).toMatchObject({ refused: "length", lectureId: "a".repeat(24) }); expect(here()!.tidy).toBeUndefined();
  youtube = () => "ready"; expect(await checkUploaded()).toBe(false); expect(here()).toBeDefined();
  expect(await uploadAgain({ ...here()!, part: 1 })).toBe("video-2"); expect(disk.published.map((p) => [p.videoId, p.lectureId])).toEqual([["video-1", undefined], ["video-2", "a".repeat(24)]]);
  expect(here()!.refused).toBeUndefined(); await checkUploaded(); expect(here()).toBeUndefined();
});
test("no answer, an expired connection and a video that YouTube doesn't know never delete anything", async () => {
  await upload();
  youtube = () => "down"; await expect(checkUploaded()).rejects.toThrow(); youtube = () => "expired"; expect(await checkUploaded()).toBe(false); expect(here()).toMatchObject({ tidy: true });
  youtube = () => "gone"; why = "gone"; expect([await checkUploaded(), await checkUploaded(), await checkUploaded()]).toEqual([true, true, false]); expect(here()).toMatchObject({ refused: "gone" });
});
test("without auto-delete the file stays, also when it was turned off while YouTube was busy", async () => {
  await upload(); setAutoDeleteAfterUpload(false); youtube = () => "ready"; expect(await checkUploaded()).toBe(false); expect(here()).toMatchObject({ accepted: true });
  setAutoDeleteAfterUpload(true); expect(await checkUploaded()).toBe(false); expect(here()).toBeDefined();
});
test("a file that is open in another tab is tried again", async () => {
  await upload(); youtube = () => "ready"; disk.locked = true; expect(await checkUploaded()).toBe(true); expect(here()).toBeDefined(); disk.locked = false; expect(await checkUploaded()).toBe(false); expect(here()).toBeUndefined();
});
test("what YouTube said is kept beside the video, and a broken word in it is left out", () => {
  const read = (more: object) => readSaved(JSON.stringify({ ...made, videoId: "video-1", ...more }))!;
  expect(read({ tidy: true, refused: "length" })).toMatchObject({ tidy: true, refused: "length" }); expect(read({ tidy: "yes", accepted: 1, refused: 5 })).toEqual({ ...made, videoId: "video-1" });
  expect([read({}), read({ accepted: true }), read({ refused: "claim" }), readSaved(JSON.stringify(made))!].map(unsure)).toEqual([true, false, false, false]);
});
