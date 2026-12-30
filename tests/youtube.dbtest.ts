import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { GET as start } from "@/app/api/integrations/youtube/route";
import { GET as back } from "@/app/api/integrations/youtube/callback/route";
import { POST as startUploadRoute } from "@/app/api/integrations/youtube/upload/route";
import { GET as videosRoute } from "@/app/api/integrations/youtube/videos/route";
import { Batch, Deed, RateLimit, YouTubeLink } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { lock, unlock, YouTubeError } from "@/lib/youtube";
import { disconnectYouTube, publishRecordedLecture } from "@/server/actions/youtube";
import { channelNow, linkNow } from "@/server/youtube";

let me: Pick<ReadyUser, "id" | "name" | "role"> | null = null;
vi.hoisted(() => { process.env.APP_BASE_URL = "https://site.example"; });
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/server/push", () => ({ push: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (!me || (roles.length && !roles.includes(me.role))) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, requireUser: who, requirePermission: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const UP = "https://www.googleapis.com/auth/youtube.upload", READ = "https://www.googleapis.com/auth/youtube.readonly", LASTING = "1//made-up-lasting-key";
/** A small Google: what it was asked, and what it answers. */
let asked: { url: string; body: URLSearchParams }[] = [], google: { token: [number, object]; channels: [number, object]; videos?: [number, object]; revoke: number };
const admin = { id: "6b335648e9ce55b30df051f5", name: "Office", role: "admin" as const };
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); me = admin; asked = [];
  vi.stubEnv("YOUTUBE_CLIENT_ID", "made-up-id"); vi.stubEnv("YOUTUBE_CLIENT_SECRET", "made-up-secret"); vi.stubEnv("AUTH0_SECRET", "a-secret-for-tests");
  google = { token: [200, { access_token: "hour", refresh_token: LASTING, scope: `${READ} ${UP}` }], channels: [200, { items: [{ id: "UC123", snippet: { title: "Prime Step" }, status: { longUploadsStatus: "allowed" } }] }], revoke: 200 };
  vi.stubGlobal("fetch", async (url: string, init: { body?: URLSearchParams }) => {
    asked.push({ url, body: init.body instanceof URLSearchParams ? init.body : new URLSearchParams() });
    if (url.includes("/upload/youtube/v3/videos")) {
      return new Response(null, { status: 200, headers: { location: "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=u1" } });
    }
    const [status, body] = url.includes("/revoke") ? [google.revoke, {}] : url.includes("/token") ? google.token : url.includes("/v3/videos") ? google.videos! : google.channels;
    return Response.json(body, { status });
  });
});
afterAll(async () => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const go = async (from = "same-origin") => { const r = await start(new Request("https://site.example/api/integrations/youtube", { headers: { "sec-fetch-site": from } })); return { to: new URL(r.headers.get("location")!), cookie: r.headers.get("set-cookie") ?? "" }; };
const answer = async (cookie: string, q: Record<string, string>) => { const r = await back(new NextRequest(`https://site.example/api/integrations/youtube/callback?${new URLSearchParams(q)}`, { headers: { cookie: cookie.split(";")[0] } })); expect(r.headers.get("set-cookie")).toMatch(/cc_youtube=;.*Max-Age=0/i); return new URL(r.headers.get("location")!); };
const connect = async () => { const { to, cookie } = await go(); return answer(cookie, { state: to.searchParams.get("state")!, code: "one-time" }); };

test("The Architect connects the channel, and its lasting key is stored locked", async () => {
  const { to, cookie } = await go(), q = to.searchParams;
  expect(to.origin + to.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
  expect(Object.fromEntries(q)).toMatchObject({ client_id: "made-up-id", redirect_uri: "https://site.example/api/integrations/youtube/callback", access_type: "offline", code_challenge_method: "S256", scope: `${UP} ${READ}` });
  expect(cookie).toMatch(/HttpOnly/i); expect(cookie).toMatch(/Secure/i); expect(cookie).toMatch(/SameSite=lax/i); expect(to.href).not.toContain("made-up-secret");
  expect((await answer(cookie, { state: q.get("state")!, code: "one-time" })).href).toBe("https://site.example/admin/youtube?connected=1");
  const { createHash } = await import("node:crypto"), sent = asked[0].body;
  expect(createHash("sha256").update(sent.get("code_verifier")!).digest("base64url")).toBe(q.get("code_challenge")); expect(sent.get("code")).toBe("one-time");
  const link = (await linkNow())!; expect(link).toMatchObject({ _id: "main", channel: "UC123", title: "Prime Step" });
  expect(JSON.stringify(link)).not.toContain(LASTING); expect(unlock(link.key)).toBe(LASTING); expect(await Deed.countDocuments({ did: /Connected.*Prime Step/ })).toBe(1);
  expect(await channelNow(link)).toEqual({ channel: { id: "UC123", title: "Prime Step", long: true } });
});
test("nobody else can start it or finish it", async () => {
  const mine = await go();
  for (const role of ["teacher", "management", "student"] as const) {
    me = { ...admin, role }; expect((await go()).to.href).toBe("https://site.example/admin/youtube");
    expect((await answer(mine.cookie, { state: mine.to.searchParams.get("state")!, code: "x" })).search).toBe(""); expect((await disconnectYouTube()).ok).toBe(false);
  }
  me = null; expect((await go()).to.href).toBe("https://site.example/admin/youtube"); me = admin; expect((await go("cross-site")).to.href).toBe("https://site.example/admin/youtube");
  expect(asked).toEqual([]); expect(await linkNow()).toBeNull();
});
test("an answer that belongs to no try of this browser is never used", async () => {
  const { to, cookie } = await go(), state = to.searchParams.get("state")!, other = await go();
  for (const [c, s] of [["", state], [cookie, ""], [cookie, `${state}x`], [other.cookie, state], ["cc_youtube=.", ""], ["cc_youtube=a", "a"]]) expect((await answer(c, { state: s, code: "x" })).searchParams.get("trouble")).toBe("old");
  expect(asked).toEqual([]); expect(await linkNow()).toBeNull();
});
test("each thing that goes wrong has its own word, and nothing is stored", async () => {
  const { to, cookie } = await go(), state = to.searchParams.get("state")!; expect((await answer(cookie, { state, error: "access_denied" })).searchParams.get("trouble")).toBe("denied"); expect(asked).toEqual([]);
  const good = structuredClone(google), cases: [string, Partial<typeof google>][] = [
    ["scopes", { token: [200, { access_token: "h", refresh_token: LASTING, scope: READ }] }], ["scopes", { token: [200, { access_token: "h", scope: `${READ} ${UP}` }] }], ["old", { token: [400, { error: "invalid_grant" }] }], ["client", { token: [401, { error: "invalid_client" }] }],
    ["api", { channels: [403, { error: { errors: [{ reason: "accessNotConfigured" }] } }] }], ["channel", { channels: [200, { items: [] }] }], ["google", { channels: [500, {}] }],
  ];
  for (const [why, now] of cases) { await RateLimit.deleteMany({}); google = { ...structuredClone(good), ...now }; expect((await connect()).searchParams.get("trouble")).toBe(why); }
  expect(await linkNow()).toBeNull();
});
test("a key that stopped working is said so, and one that can't be opened is never sent to Google", async () => {
  await connect(); const link = (await linkNow())!; google.token = [400, { error: "invalid_grant" }]; expect(await channelNow(link)).toEqual({ trouble: "key" });
  asked = []; vi.stubEnv("AUTH0_SECRET", "another-secret"); expect(await channelNow(link)).toEqual({ trouble: "key" }); expect(asked).toEqual([]); expect(() => unlock(link.key)).toThrow(YouTubeError);
  const kept = lock("a"); expect(lock("a")).not.toBe(kept); expect(() => unlock(`${kept.slice(0, -2)}AA`)).toThrow(YouTubeError);
});
test("disconnecting gives the key back to Google and forgets it, also when Google can't be told", async () => {
  await connect(); asked = []; expect(await disconnectYouTube()).toEqual({ ok: true, message: "Disconnected" });
  expect(asked.map((a) => [a.url, a.body.get("token")])).toEqual([["https://oauth2.googleapis.com/revoke", LASTING]]); expect(await linkNow()).toBeNull();
  await connect(); google.revoke = 500; expect((await disconnectYouTube()).message).toContain("myaccount.google.com"); expect(await YouTubeLink.countDocuments()).toBe(0);
});
test("too many tries have to wait, and without its settings nothing starts", async () => {
  vi.stubEnv("YOUTUBE_CLIENT_SECRET", ""); expect((await go()).to.href).toBe("https://site.example/admin/youtube"); vi.stubEnv("YOUTUBE_CLIENT_SECRET", "s");
  for (let i = 0; i < 9; i++) await go(); expect((await go()).to.searchParams.get("trouble")).toBe("slow");
});
test("only The Architect can start a YouTube upload, and the response never contains OAuth tokens", async () => {
  await connect();
  const batch = await Batch.create({ name: "SQL — 6:15 PM", code: "RKBRQ2", teacherId: admin.id, students: [] });
  const req = (from = "same-origin") => new Request("https://site.example/api/integrations/youtube/upload", {
    method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": from, origin: "https://site.example" },
    body: JSON.stringify({ classId: String(batch._id), title: "SQL — 6:15 PM — 2026-12-29", size: 250_000, mimeType: "video/mp4" }),
  });

  for (const role of ["teacher", "management", "student"] as const) {
    me = { ...admin, role };
    expect((await startUploadRoute(req())).status).toBe(401);
  }
  me = admin;
  const ok = await startUploadRoute(req());
  expect(ok.status).toBe(200);
  const body = (await ok.json()) as { uploadUrl?: string };
  expect(body.uploadUrl).toContain("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable");
  expect(JSON.stringify(body)).not.toContain(LASTING);
  expect(JSON.stringify(body)).not.toContain("hour");

  // Architect publishes uploaded video to that class's Lectures tab (idempotent per videoId)
  me = { ...admin, role: "teacher" };
  expect((await publishRecordedLecture({ classId: String(batch._id), videoId: "dQw4w9WgXcQ", title: "SQL Joins", recordedAt: Date.now(), seconds: 320 })).ok).toBe(false);
  me = admin;
  const first = await publishRecordedLecture({ classId: String(batch._id), videoId: "dQw4w9WgXcQ", title: "SQL Joins", recordedAt: Date.now(), seconds: 320 });
  expect(first.ok).toBe(true);
  const second = await publishRecordedLecture({ classId: String(batch._id), videoId: "dQw4w9WgXcQ", title: "SQL Joins", recordedAt: Date.now(), seconds: 320 });
  expect(second.ok).toBe(true);
  const fresh = await Batch.findById(batch._id).lean();
  expect(fresh?.lectures).toHaveLength(1);
  expect(fresh?.lectures[0]?.youtubeUrl).toBe("https://youtu.be/dQw4w9WgXcQ");

  // YouTube refused that video, so the same lecture gets the new one. A lecture of another class is never touched.
  const mend = (lectureId: string) => publishRecordedLecture({ classId: String(batch._id), videoId: "newVideo123", title: "SQL Joins", recordedAt: Date.now(), seconds: 320, lectureId });
  const other = await Batch.create({ name: "Other", code: "OTHER2", teacherId: admin.id, students: [], lectures: [{ title: "Mine", youtubeUrl: "https://youtu.be/stays00" }] }), id = String(fresh!.lectures[0]!._id);
  expect(await mend(id)).toMatchObject({ ok: true, data: { lectureId: id } }); expect((await Batch.findById(batch._id).lean())!.lectures.map((l) => l.youtubeUrl)).toEqual(["https://youtu.be/newVideo123"]);
  await publishRecordedLecture({ classId: String(batch._id), videoId: "newVideo456", title: "SQL Joins", recordedAt: Date.now(), seconds: 1, lectureId: String(other.lectures[0]!._id) }); expect((await Batch.findById(other._id).lean())!.lectures[0]!.youtubeUrl).toBe("https://youtu.be/stays00");
});
test("a video counts as ready only when YouTube says that it is processed, and only The Architect may ask", async () => {
  await connect(); asked = [];
  const look = async (ids: string) => { const r = await videosRoute(new Request(`https://site.example/api/integrations/youtube/videos?ids=${ids}`)); return { status: r.status, body: await r.json() as { videos?: { id: string; state: string; why: string }[]; trouble?: string } }; };
  for (const role of ["teacher", "management", "student"] as const) { me = { ...admin, role }; expect((await look("aaaaaa")).status).toBe(401); } me = admin;
  for (const bad of ["", "a b", "x", "../../etc", Array.from({ length: 51 }, (_, i) => `video-${i}`).join(",")]) expect((await look(bad)).status).toBe(400); expect(asked).toEqual([]);
  google.videos = [200, { items: [{ id: "played1", status: { uploadStatus: "processed" } }, { id: "working", status: { uploadStatus: "uploaded" } }, { id: "strange", status: { uploadStatus: "something new" } }, { id: "nothing" }, { id: "toolong", status: { uploadStatus: "rejected", rejectionReason: "length" } }, { id: "broken1", status: { uploadStatus: "failed", failureReason: "codec" } }, { id: "deleted", status: { uploadStatus: "deleted" } }] }];
  const now = await look("played1,working,strange,nothing,toolong,broken1,deleted,unknown"); expect(now.status).toBe(200); expect(JSON.stringify(now.body)).not.toMatch(/hour|1\/\//);
  expect(now.body.videos!.map((v) => [v.id, v.state, v.why])).toEqual([["played1", "ready", ""], ["working", "working", ""], ["strange", "working", ""], ["nothing", "working", ""], ["toolong", "refused", "length"], ["broken1", "refused", "codec"], ["deleted", "gone", "gone"], ["unknown", "gone", "gone"]]);
  // An answer that isn't an answer is never read as "ready" or "gone".
  for (const [answer, status, trouble] of [[[500, {}], 502, "google"], [[200, {}], 502, "google"], [[403, { error: { errors: [{ reason: "quotaExceeded" }] } }], 502, "quota"], [[401, {}], 409, "key"]] as [[number, object], number, string][]) { google.videos = answer; expect(await look("played1")).toMatchObject({ status, body: { trouble } }); }
  google.token = [400, { error: "invalid_grant" }]; expect(await look("played1")).toMatchObject({ status: 409, body: { trouble: "key" } });
  await disconnectYouTube(); expect(await look("played1")).toMatchObject({ status: 409, body: { trouble: "channel" } });
});
