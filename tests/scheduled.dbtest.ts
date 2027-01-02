import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/classes/[id]/files/[file]/route";
import { findResources } from "@/lib/class-resources";
import { toLocalInput } from "@/lib/format";
import { Announcement, Batch, CallNumber, ClassFile, PlannedPost, TelegramLink, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AnnouncementDoc, PlannedPostDoc, Role } from "@/lib/types";
import { cancelAnnouncement, deleteAnnouncement, postAnnouncement, sendAnnouncementNow } from "@/server/actions/classes";
import { deliver, deliverDue, plansOf, woken } from "@/server/announcements";
import { view } from "@/server/app-views";
import { dropForgotten, keepClassFile } from "@/server/class-files";
import { resourcesOf } from "@/server/class-resources";

let me: ReadyUser, jobs: Promise<unknown>[] = [];
const out: { to: string; body: Record<string, unknown> }[] = [], queued: { id: string; delay: number; keep: number }[] = [], pushed: { to: string[]; title: string; body: string; tag?: string; browserOnly?: boolean }[] = [];
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => Promise<unknown>) => load() }));
vi.mock("@/lib/cloud-photos", () => ({ cloudPhotos: () => null, putFile: vi.fn(), putPhoto: vi.fn(), dropFile: vi.fn(), dropPhoto: vi.fn(), dropMedia: vi.fn(), photoUrl: () => null, photoFile: vi.fn(), getFile: vi.fn() }));
vi.mock("@/lib/format", async (real) => ({ ...(await real<object>()), hourInIndia: () => 12 }));
vi.mock("@vercel/queue", () => ({ send: async (_t: string, p: { id: string }, o: { delaySeconds: number; retentionSeconds: number }) => void queued.push({ id: p.id, delay: o.delaySeconds, keep: o.retentionSeconds }) }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve().then(f)) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/server/push", async (real) => ({ ...(await real<object>()), push: (to: unknown[], p: (typeof pushed)[number]) => void pushed.push({ to: to.map(String), title: p.title, body: p.body, tag: p.tag, ...(p.browserOnly && { browserOnly: true }) }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", needsName: () => false, requirePageUser: who, getUser: async () => me, requireUser: who, requirePollingUser: who, requirePermission: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const HOUR = 3600_000, DAY = 24 * HOUR, telegram = "api.telegram.org", email = "api.resend.com", calls = "www.fast2sms.com";
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
let teacher: ReadyUser, asha: ReadyUser, id: string;
const settle = async () => { while (jobs.length) await Promise.all(jobs.splice(0)); };
const post = async (more: object) => { me = teacher; const r = await postAnnouncement({ id, message: "No class today", ...more }); await settle(); return r; };
const later = (ms: number) => toLocalInput(new Date(Date.now() + ms));
const onlyPlan = async () => (await PlannedPost.findOne().lean<PlannedPostDoc>())!;
/** As if its time had come `ago` milliseconds ago. */
const due = (_id: unknown, ago = 1000) => PlannedPost.updateOne({ _id } as object, { $set: { at: new Date(Date.now() - ago) } });
const hosts = () => out.map((o) => o.to).sort();
const clear = () => { out.length = queued.length = pushed.length = 0; };
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); jobs = []; clear();
  vi.stubEnv("RESEND_API_KEY", "test"); vi.stubEnv("TELEGRAM_BOT_TOKEN", "1:made-up"); vi.stubEnv("TELEGRAM_BOT_NAME", "made_up_bot"); vi.stubEnv("FAST2SMS_API_KEY", "made-up"); vi.stubEnv("FAST2SMS_VOICE_FILE", "30023"); vi.stubEnv("VERCEL", "1");
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => { out.push({ to: new URL(url).host, body: [JSON.parse(init.body)].flat()[0] }); return Response.json({ ok: true, result: {}, return: true }); });
  [teacher, asha] = await Promise.all([make("Kavita Joshi", "teacher"), make("Asha Rao")]); const _id = new Types.ObjectId(); id = String(_id);
  await Batch.collection.insertOne({ _id, name: "Python", code: id, teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(asha.id)], lectures: [] } as never);
  await TelegramLink.create({ _id: asha.id, chat: 77 } as object); await CallNumber.create({ _id: asha.id, number: "9876543210" } as object);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a scheduled one waits where nobody sees it, then goes out every way its type does", async () => {
  expect(await post({ kind: "off", at: later(DAY) })).toMatchObject({ ok: true, message: expect.stringContaining("It goes out on") });
  expect(await Announcement.countDocuments()).toBe(0); expect(hosts()).toEqual([]); expect(pushed).toEqual([]);
  me = asha; expect(((await view(["classes", id], new URLSearchParams())) as { posts: object[] }).posts).toEqual([]);
  const p = await onlyPlan(); expect(p.status).toBe("scheduled"); expect(queued).toHaveLength(1); expect(queued[0]!.delay).toBeGreaterThan(DAY / 1000 - 120); expect(queued[0]!.keep).toBe(queued[0]!.delay + 86_400);
  // Too early changes nothing.
  expect(await deliver(p._id)).toBe(false); expect(await deliverDue()).toBe(0); expect(await Announcement.countDocuments()).toBe(0);
  await due(p._id); await woken(String(p._id)); await settle();
  const a = (await Announcement.findOne().lean<AnnouncementDoc>())!; expect(String(a._id)).toBe(String(p._id)); expect(a).toMatchObject({ message: "No class today", kind: "off" }); expect(Date.now() - +new Date(a.createdAt)).toBeLessThan(10_000);
  expect(hosts()).toEqual([email, telegram, calls].sort()); expect(pushed).toMatchObject([{ to: [asha.id], title: "Python · Class Off" }]); expect((await onlyPlan()).status).toBe("published");
  // Nobody watched it go out, so what became of the calls stands in the teacher's list.
  expect((await plansOf(id))[0]).toMatchObject({ status: "published", why: "1 phone will ring within a minute." });
  await post({ kind: "off", at: later(DAY) }); const next = (await PlannedPost.findOne({ status: "scheduled" }).lean<PlannedPostDoc>())!; expect(await sendAnnouncementNow({ id, planId: String(next._id) })).toMatchObject({ ok: true, message: expect.stringMatching(/^Announcement posted\. No phone rings again/) }); await settle();
});
test("however many try at once, and however often, it goes out once", async () => {
  await post({ kind: "timing", message: "Class at 6 pm", at: later(HOUR) }); const p = await onlyPlan(); await due(p._id);
  const got = await Promise.all([...Array.from({ length: 8 }, () => deliver(p._id)), deliverDue(), deliverDue()]); await settle();
  expect(got.slice(0, 8).filter(Boolean).length + Number(got[8]) + Number(got[9])).toBe(1); await woken(String(p._id)); await deliverDue(); await settle();
  expect(await Announcement.countDocuments()).toBe(1); expect(pushed).toHaveLength(1); expect(hosts()).toEqual([email, telegram].sort());
});
test("one that broke off halfway is taken up again after two minutes, still once", async () => {
  await post({ kind: "timing", message: "Class at 6 pm", at: later(HOUR) }); const p = await onlyPlan(); await due(p._id);
  await Announcement.create({ _id: p._id, title: "Class at 6 pm", message: "Class at 6 pm", batchId: id, createdBy: teacher.id, targetRole: "student", kind: "timing" } as object); await PlannedPost.updateOne({ _id: p._id } as object, { $set: { status: "sending", claimedAt: new Date() } });
  // The queue has to ask again: whoever holds it may still be at work.
  await expect(woken(String(p._id))).rejects.toThrow("on its way"); expect(pushed).toEqual([]);
  await PlannedPost.updateOne({ _id: p._id } as object, { $set: { claimedAt: new Date(Date.now() - 3 * 60_000) } }); await woken(String(p._id)); await settle(); expect(pushed).toHaveLength(1); expect(await Announcement.countDocuments()).toBe(1);
});
test("it reaches who is in the class when it goes out, not who was in it when it was written", async () => {
  const ravi = await make("Ravi Das"), dev = await make("Dev Shah"); await TelegramLink.create({ _id: ravi.id, chat: 88 } as object); await TelegramLink.create({ _id: dev.id, chat: 99 } as object);
  await post({ kind: "timing", message: "Class at 6 pm", at: later(HOUR) }); await Batch.updateOne({ _id: id } as object, { $set: { students: [ravi.id] } }); await due((await onlyPlan())._id); await deliverDue(); await settle();
  expect(pushed[0]!.to).toEqual([ravi.id]); expect(out.filter((o) => o.to === telegram).map((o) => String(o.body.chat_id))).toEqual(["88"]);
});
test("a cancelled one never goes out, and its files go", async () => {
  me = teacher; const f = await keepClassFile(new Types.ObjectId(id), teacher.id, Buffer.concat([Buffer.from("%PDF-1.7"), Buffer.alloc(200, 32)]), { name: "Loops.pdf", width: 0, height: 0 });
  await post({ kind: "resource", message: "", files: [{ id: f.id, title: "Loops" }], at: later(3 * DAY) }); const p = await onlyPlan(), ask = { id, planId: String(p._id) };
  // Its file waits with it, even past the day after which forgotten ones are cleared.
  await ClassFile.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 2 * DAY) } }); await dropForgotten(); expect(await ClassFile.countDocuments()).toBe(1);
  me = asha; expect(await cancelAnnouncement(ask)).toMatchObject({ ok: false }); expect(await sendAnnouncementNow(ask)).toMatchObject({ ok: false }); me = await make("Other Teacher", "teacher"); expect(await cancelAnnouncement(ask)).toMatchObject({ ok: false });
  me = teacher; expect(await cancelAnnouncement(ask)).toMatchObject({ ok: true }); await settle(); expect(await ClassFile.countDocuments()).toBe(0);
  await due(p._id); await deliverDue(); await woken(String(p._id)); await settle(); expect(await Announcement.countDocuments()).toBe(0); expect(pushed).toEqual([]);
  expect(await cancelAnnouncement(ask)).toMatchObject({ ok: false }); expect(await sendAnnouncementNow(ask)).toMatchObject({ ok: false }); expect(await plansOf(id)).toMatchObject([{ status: "cancelled", kind: "resource", message: "Shared Loops", attached: 1 }]);
});
test("a teacher can send one that waits right away, and it doesn't come a second time", async () => {
  await post({ kind: "casual", message: "Bring a pen", at: later(2 * DAY) }); const p = await onlyPlan(); expect(await sendAnnouncementNow({ id, planId: String(p._id) })).toMatchObject({ ok: true }); await settle();
  expect(pushed).toMatchObject([{ title: "Python · Casual", browserOnly: true }]); expect(hosts()).toEqual([]); await woken(String(p._id)); await deliverDue(); await settle(); expect(pushed).toHaveLength(1); expect((await plansOf(id))[0]).toMatchObject({ status: "published" });
});
test("nothing goes to a class that is closed, and today's news isn't sent tomorrow", async () => {
  await post({ kind: "off", at: later(HOUR) }); const late = await onlyPlan(); await due(late._id, 7 * HOUR); await deliverDue(); expect(await PlannedPost.findById(late._id).lean()).toMatchObject({ status: "cancelled", why: "It couldn't be sent in time." });
  // A casual one is still worth reading later.
  await post({ kind: "casual", message: "Read this", at: later(HOUR) }); const casual = (await PlannedPost.findOne({ kind: "casual" }).lean<PlannedPostDoc>())!; await due(casual._id, 7 * HOUR); await deliverDue(); await settle(); expect(await Announcement.countDocuments()).toBe(1); clear();
  await post({ kind: "timing", message: "Class at 6 pm", at: later(HOUR) }); const t = (await PlannedPost.findOne({ kind: "timing" }).lean<PlannedPostDoc>())!; await due(t._id); await Batch.updateOne({ _id: id } as object, { $set: { archivedAt: new Date() } }); await deliverDue(); await settle();
  expect(await PlannedPost.findById(t._id).lean()).toMatchObject({ status: "cancelled", why: expect.stringContaining("archived") }); expect(pushed).toEqual([]); expect(await Announcement.countDocuments()).toBe(1);
});
test("a longer wait than the queue allows is made of several", async () => {
  await post({ kind: "timing", message: "Class at 6 pm", at: later(20 * DAY) }); expect(queued[0]).toMatchObject({ delay: 6 * 86_400, keep: 7 * 86_400 }); const p = await onlyPlan();
  await woken(String(p._id)); expect(queued).toHaveLength(2); expect(await Announcement.countDocuments()).toBe(0); expect((await onlyPlan()).status).toBe("scheduled");
  // On your own computer nothing is queued. An open page delivers it.
  vi.stubEnv("VERCEL", ""); clear(); await post({ kind: "timing", message: "Again", at: later(HOUR) }); expect(queued).toEqual([]);
});
test("a time that is past, too far, or still has a blank in its words is refused", async () => {
  for (const bad of [{ at: later(-HOUR) }, { at: later(91 * DAY) }, { at: "tomorrow" }, { kind: "timing", message: "Class at ___" }]) expect(await post(bad)).toMatchObject({ ok: false });
  expect(await PlannedPost.countDocuments()).toBe(0); expect(await Announcement.countDocuments()).toBe(0); expect(pushed).toEqual([]);
  await PlannedPost.insertMany(Array.from({ length: 30 }, () => ({ batch: id, by: teacher.id, message: "x", at: new Date(Date.now() + DAY), status: "scheduled" })) as never); expect(await post({ at: later(DAY) })).toMatchObject({ ok: false, message: expect.stringContaining("30 announcements already wait") });
});
test("pressing Post again after a lost answer posts nothing twice", async () => {
  const key = String(new Types.ObjectId()); for (let i = 0; i < 3; i++) expect(await post({ kind: "timing", message: "Class at 6 pm", key })).toMatchObject({ ok: true });
  expect(await Announcement.countDocuments()).toBe(1); expect(pushed).toHaveLength(1); expect(hosts()).toEqual([email, telegram].sort());
  const two = String(new Types.ObjectId()); for (let i = 0; i < 2; i++) expect(await post({ message: "Later", at: later(DAY), key: two })).toMatchObject({ ok: true }); expect(await PlannedPost.countDocuments()).toBe(1);
  // Somebody else's id is no way in, and tells nothing.
  const other = await make("Other Teacher", "teacher"), b = new Types.ObjectId(); await Batch.collection.insertOne({ _id: b, name: "React", code: String(b), teacherId: new Types.ObjectId(other.id), students: [], lectures: [] } as never); me = other;
  expect(await postAnnouncement({ id: String(b), message: "Hi", key })).toMatchObject({ ok: false }); expect(await Announcement.countDocuments()).toBe(1);
});
test("resources keep their names, are listed newest first, and can be searched and filtered", async () => {
  me = teacher; const file = (name: string, data: Buffer) => keepClassFile(new Types.ObjectId(id), teacher.id, data, { name, width: 0, height: 0 }), pdf = await file("ch3.pdf", Buffer.concat([Buffer.from("%PDF-1.7"), Buffer.alloc(200, 32)])), code = await file("loops.py", Buffer.from("for i in range(3):\n  print(i)\n"));
  expect(await post({ kind: "resource", message: "For Friday's test", files: [{ id: pdf.id, title: "Loops, chapter 3" }, code.id], links: [{ label: "Watch loops", url: "https://www.youtube.com/watch?v=M7lc1UVf-VE" }, { label: "Python docs", url: "https://docs.python.org/3/" }] })).toMatchObject({ ok: true });
  await post({ kind: "casual", message: "Look at https://example.com" }); await post({ kind: "resource", message: "Loops notes\nhttps://example.com/loops" });
  const all = await resourcesOf(id); expect(all.map((r) => [r.type, r.title])).toEqual([["link", "Loops notes"], ["pdf", "Loops, chapter 3"], ["doc", "loops.py"], ["video", "Watch loops"], ["link", "Python docs"]]);
  expect(all[1]).toMatchObject({ by: "Kavita Joshi", url: `/api/classes/${id}/files/${pdf.id}`, save: `/api/classes/${id}/files/${pdf.id}?save` }); expect(all[2]).toMatchObject({ url: "", about: expect.stringContaining("PY") });
  expect(findResources(all, "LOOPS", "all")).toHaveLength(4); expect(findResources(all, "loops chapter", "pdf")).toHaveLength(1); expect(findResources(all, "friday kavita", "link").map((r) => r.title)).toEqual(["Python docs"]); expect(findResources(all, "zebra", "all")).toEqual([]);
  // The phone app shows words only, so the links are written out there.
  me = asha; const seen = ((await view(["classes", id], new URLSearchParams())) as { posts: { message: string }[] }).posts.map((p) => p.message); expect(seen[2]).toContain("Python docs\nhttps://docs.python.org/3/"); expect(seen[2]).toContain("2 files on this one");
  me = teacher; const a = (await Announcement.findOne({ message: "For Friday's test" }).lean<AnnouncementDoc>())!; expect(await deleteAnnouncement({ id, announcementId: String(a._id) })).toMatchObject({ ok: true }); await settle(); expect((await resourcesOf(id)).map((r) => r.title)).toEqual(["Loops notes"]); expect(await ClassFile.countDocuments()).toBe(0);
});
test("a resource needs no words, links with a name go only there, and a bad link is refused", async () => {
  expect(await post({ kind: "resource", message: "", links: [{ label: "Python docs", url: "https://docs.python.org/3/" }] })).toMatchObject({ ok: true }); expect((await Announcement.findOne().lean<AnnouncementDoc>())!.message).toBe("Shared Python docs"); expect((await resourcesOf(id))[0]!.note).toBe("");
  for (const bad of [{ kind: "casual", links: [{ label: "A", url: "https://a.in" }] }, { kind: "resource", links: [{ label: "", url: "https://a.in" }] }, { kind: "resource", links: [{ label: "A", url: "javascript:alert(1)" }] }, { kind: "resource", message: "" }]) expect(await post(bad)).toMatchObject({ ok: false });
  expect(await Announcement.countDocuments()).toBe(1);
});

/* ---- One announcement for several classes ---- */
const more = async (name: string, by: ReadyUser, students: ReadyUser[], rest: object = {}) => { const _id = new Types.ObjectId(); await Batch.collection.insertOne({ _id, name, code: String(_id), teacherId: new Types.ObjectId(by.id), students: students.map((s) => new Types.ObjectId(s.id)), lectures: [], ...rest } as never); return String(_id); };
const inClass = async (b: string) => (await Announcement.find({ batchId: b }).lean<AnnouncementDoc[]>());
test("one announcement goes to every class that is ticked, once in each, however often Post is pressed", async () => {
  const ravi = await make("Ravi Das"), java = await more("Java", teacher, [ravi]), react = await more("React", teacher, [ravi]), key = String(new Types.ObjectId());
  for (let i = 0; i < 3; i++) expect(await post({ kind: "casual", message: "Bring your laptops", key, also: [java, java, id] })).toMatchObject({ ok: true, message: "Announcement posted in 2 classes" });
  expect([await inClass(id), await inClass(java), await inClass(react)].map((l) => l.length)).toEqual([1, 1, 0]);
  expect(pushed.map((p) => p.title).sort()).toEqual(["Java · Casual", "Python · Casual"]);
  // The answer got lost after the first class: the rest still get it, and the first one not again.
  await Announcement.deleteMany({ batchId: java }); clear(); await post({ kind: "casual", message: "Bring your laptops", key, also: [java] });
  expect([await inClass(id), await inClass(java)].map((l) => l.length)).toEqual([1, 1]); expect(pushed).toHaveLength(1);
});
test("nobody posts in a class they don't teach, and then no class gets it", async () => {
  const other = await make("Other Teacher", "teacher"), theirs = await more("Java", other, []), closed = await more("Old batch", teacher, [], { archivedAt: new Date() });
  expect(await post({ message: "Hi", also: [theirs] })).toMatchObject({ ok: false }); expect(await post({ message: "Hi", also: [closed] })).toMatchObject({ ok: false, message: expect.stringContaining("Old batch is archived") });
  const java = await more("Java 2", teacher, []); await PlannedPost.insertMany(Array.from({ length: 30 }, () => ({ batch: java, by: teacher.id, message: "x", at: new Date(Date.now() + DAY), status: "scheduled" })) as never);
  expect(await post({ message: "Hi", at: later(DAY), also: [java] })).toMatchObject({ ok: false, message: expect.stringContaining("Java 2") });
  expect(await Announcement.countDocuments()).toBe(0); expect(await PlannedPost.countDocuments({ batch: id })).toBe(0);
});
test("the classes share the files, which go only when the last of them is gone", async () => {
  const java = await more("Java", teacher, []), react = await more("React", teacher, []), f = await keepClassFile(new Types.ObjectId(id), teacher.id, Buffer.concat([Buffer.from("%PDF-1.7"), Buffer.alloc(200, 32)]), { name: "Loops.pdf", width: 0, height: 0 }), key = String(new Types.ObjectId()), ask = { kind: "resource", message: "Notes", files: [{ id: f.id, title: "Loops" }], key };
  expect(await post({ ...ask, also: [java] })).toMatchObject({ ok: true });
  // One more class on a second try finds the file, though it is posted already.
  expect(await post({ ...ask, also: [java, react] })).toMatchObject({ ok: true });
  const open = async (b: string) => (await GET(new Request("http://x/"), { params: Promise.resolve({ id: b, file: f.id }) } as never)).status;
  me = teacher; expect([await open(id), await open(java), await open(react), await open(await more("SQL", teacher, []))]).toEqual([200, 200, 200, 404]);
  for (const [i, b] of [id, java, react].entries()) { me = teacher; expect(await deleteAnnouncement({ id: b, announcementId: String((await inClass(b))[0]!._id) })).toMatchObject({ ok: true }); await settle(); expect(await ClassFile.countDocuments()).toBe(i < 2 ? 1 : 0); }
});
test("a student of two classes that are both off is called once, and a planned one waits in each class", async () => {
  const java = await more("Java", teacher, [asha]), r = await post({ kind: "off", also: [java] }); if (!r.ok) throw new Error(r.message);
  expect(await Announcement.countDocuments()).toBe(2); expect(hosts().filter((h) => h === telegram)).toHaveLength(2); expect(r.message).toContain("posted in 2 classes"); expect(r.message).toContain("Java:");
  expect(hosts().filter((h) => h === calls)).toHaveLength(1);
  clear(); expect(await post({ kind: "casual", message: "Test on Friday", at: later(DAY), also: [java] })).toMatchObject({ ok: true, message: expect.stringContaining("in 2 classes") });
  const waiting = await PlannedPost.find({ status: "scheduled" }).lean<PlannedPostDoc[]>(); expect(waiting.map((p) => String(p.batch)).sort()).toEqual([id, java].sort()); expect(queued).toHaveLength(2);
  for (const p of waiting) await due(p._id); await deliverDue(); await settle(); expect(await Announcement.countDocuments({ message: "Test on Friday" })).toBe(2);
});
