import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Announcement, Attempt, Batch, CallNumber, Exam, Fault, Member, TelegramLink, User } from "@/lib/models";
import { toLocalInput } from "@/lib/format";
import type { ReadyUser } from "@/lib/session";
import type { AnnouncementDoc, Role } from "@/lib/types";
import { forgetCallNumber, saveCallNumber } from "@/server/actions/calls";
import { postAnnouncement, sawClass } from "@/server/actions/classes";
import { shareResources } from "@/server/actions/share";
import { view } from "@/server/app-views";
import { classNews, newInClass, unreadInClasses } from "@/server/class-news";
import { studentHome } from "@/server/dashboard";
import { studentCards } from "@/server/home";

let me: ReadyUser, jobs: Promise<unknown>[] = [], hour = 12, fast2sms: () => Response = () => Response.json({ return: true });
const out: { to: string; body: Record<string, unknown> }[] = [];
const pushed: { title: string; body: string; browserOnly?: boolean }[] = [];
// These remember an answer for some seconds, and a test changes it sooner than that.
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => Promise<unknown>) => load() }));
// Calls depend on the time of day, and these tests run at any.
vi.mock("@/lib/format", async (real) => ({ ...(await real<object>()), hourInIndia: () => hour }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve().then(f)) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/server/push", async (real) => ({ ...(await real<object>()), push: (_to: unknown, p: (typeof pushed)[number]) => void pushed.push({ title: p.title, body: p.body, ...(p.browserOnly && { browserOnly: true }) }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", needsName: () => false, requirePageUser: who, getUser: async () => me, requireUser: who, requirePollingUser: who, requirePermission: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
let teacher: ReadyUser, asha: ReadyUser, id: string;
const post = async (more: object) => { me = teacher; pushed.length = out.length = 0; const r = await postAnnouncement({ id, message: "Class is at 6 pm today", ...more }); while (jobs.length) await Promise.all(jobs.splice(0)); return r; };
const last = () => Announcement.findOne({ batchId: id }).sort({ _id: -1 }).lean<AnnouncementDoc>();
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); jobs = []; hour = 12; fast2sms = () => Response.json({ return: true });
  vi.stubEnv("RESEND_API_KEY", "test"); vi.stubEnv("TELEGRAM_BOT_TOKEN", "1:made-up"); vi.stubEnv("TELEGRAM_BOT_NAME", "made_up_bot"); vi.stubEnv("FAST2SMS_API_KEY", "made-up"); vi.stubEnv("FAST2SMS_VOICE_FILE", "30023");
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => { out.push({ to: new URL(url).host, body: [JSON.parse(init.body)].flat()[0] }); return url.includes("fast2sms") ? fast2sms() : Response.json({ ok: true, result: {} }); });
  [teacher, asha] = await Promise.all([make("Kavita Joshi", "teacher"), make("Asha Rao")]); const _id = new Types.ObjectId(); id = String(_id);
  await Batch.collection.insertOne({ _id, name: "Python", code: id, teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(asha.id)], lectures: [] } as never);
  await TelegramLink.create({ _id: asha.id, chat: 77 } as object); await CallNumber.create({ _id: asha.id, number: "9876543210" } as object);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const hosts = () => out.map((o) => o.to).sort(), at = { telegram: "api.telegram.org", email: "api.resend.com", calls: "www.fast2sms.com" };

test("a Class Timing goes out by email and Telegram, says so in each, and rings nobody", async () => {
  expect(await post({ kind: "timing" })).toMatchObject({ ok: true }); expect((await last())!.kind).toBe("timing");
  expect(pushed).toEqual([{ title: "Python · Class Timing", body: "Class is at 6 pm today" }]); expect(hosts()).toEqual([at.email, at.telegram].sort());
  const said = (host: string) => out.find((o) => o.to === host)!.body;
  expect(said(at.telegram).text).toBe("Python · Class Timing, from Kavita Joshi\n\nClass is at 6 pm today"); expect(said(at.email).subject).toBe("Python · Class Timing: Class is at 6 pm today");
});
test("a Class Off goes out by email, Telegram and a call", async () => {
  expect(await post({ kind: "off", message: "No class today" })).toMatchObject({ ok: true }); expect((await last())!.kind).toBe("off");
  expect(pushed).toEqual([{ title: "Python · Class Off", body: "No class today" }]); expect(hosts()).toEqual([at.email, at.telegram, at.calls].sort());
  const said = (host: string) => out.find((o) => o.to === host)!.body;
  expect(said(at.telegram).text).toBe("Python · Class Off, from Kavita Joshi\n\nNo class today"); expect(said(at.email).subject).toBe("Python · Class Off: No class today"); expect(said(at.email).html).toContain("Class off: Python");
  // Fast2SMS learns the number and nothing else: no name, no class, no words.
  expect(said(at.calls)).toEqual({ file_id: 30023, numbers: "9876543210" });
});
test("the call says today, so from 9 PM nobody is called, and the rest still goes out", async () => {
  hour = 21; await post({ kind: "off" }); expect(hosts()).toEqual([at.email, at.telegram].sort()); hour = 0; await post({ kind: "off" }); expect(hosts()).toContain(at.calls);
});
test("whoever posts a Class Off reads whether phones ring, and why not", async () => {
  const again = () => mongoose.connection.collection("ratelimits").deleteMany({}), said = async (more: object = {}) => ((await post({ kind: "off", ...more })) as { message: string }).message;
  expect(await said()).toBe("Announcement posted. 1 phone will ring within a minute."); expect(await said()).toMatch(/No phone rings again, .* once in 10 minutes/);
  await again(); hour = 8; expect(await said()).toBe("Announcement posted. 1 phone will ring at 10 AM.");
  await again(); hour = 21; expect(await said()).toMatch(/^Announcement posted\. No phone rings, because calls stop at 9 PM\./);
  // A time that is still to come is checked as well, before it is too late.
  expect(await said({ at: toLocalInput(new Date(Date.now() + 3 * 3600_000)) })).toMatch(/^It goes out on .*\. No phone rings, because calls stop at 9 PM\./); hour = 12;
  // Do Not Disturb: Fast2SMS says yes, and rings fewer phones than it was given.
  fast2sms = () => Response.json({ return: true, request_id: "V1", numbers: 0, removed: 1, dnd: 1 }); expect(await said()).toBe("Announcement posted. No phone rings. 1 number can't be called, most likely because of Do Not Disturb.");
  // A no still posts the announcement, and its reason is kept for the Architect without anybody's number.
  await again(); fast2sms = () => Response.json({ return: false, status_code: 416, message: "Not enough balance to call 9876543210" }, { status: 400 }); const before = await Announcement.countDocuments();
  expect(await said()).toBe("Announcement posted. The calls didn't go through. The Architect can see why under Activity."); expect(await Announcement.countDocuments()).toBe(before + 1);
  const why = (await Fault.findOne({ place: "class calls" }).lean<{ message: string }>())!.message; expect(why).toContain("(416): Not enough balance to call NUMBER"); expect(why).not.toContain("9876543210");
  await CallNumber.deleteMany({}); await again(); expect(await said()).toMatch(/nobody in this class has turned calls on/);
  expect(await said({ kind: "timing" })).toBe("Announcement posted"); vi.stubEnv("FAST2SMS_VOICE_FILE", ""); expect(await said()).toBe("Announcement posted");
});
test("a Resource and a Casual one stay on CodeCitadel and in browsers", async () => {
  for (const kind of ["resource", "casual"]) { expect(await post({ kind })).toMatchObject({ ok: true }); expect((await last())!.kind).toBe(kind); expect(hosts()).toEqual([]); expect(pushed).toMatchObject([{ browserOnly: true }]); }
  // The phone asks for news by itself when it has no push. These aren't in it, and a Class Timing is.
  const phone = async () => ((await view(["reminders"], new URLSearchParams())) as { news: { title: string }[] }).news.map((n) => n.title);
  me = asha; expect(await phone()).toEqual([]); await post({ kind: "timing" }); me = asha; expect(await phone()).toEqual(["Python · Class Timing"]);
});
test("there are four types and no other, and an older phone app can still post without one", async () => {
  expect(await post({ kind: "party" })).toMatchObject({ ok: false }); expect(await Announcement.countDocuments()).toBe(0);
  expect(await post({})).toMatchObject({ ok: true }); expect((await last())!.kind).toBeUndefined(); expect(pushed).toEqual([{ title: "Python", body: "Class is at 6 pm today" }]); expect(hosts()).toEqual([]);
});
test("what is shared with a class from Share is a Resource", async () => {
  me = teacher; pushed.length = 0; expect(await shareResources({ classId: id, link: "https://example.com/loops", note: "Read this" })).toMatchObject({ ok: true });
  expect((await last())!.kind).toBe("resource"); expect(pushed[0]).toMatchObject({ title: "Python · Resource", browserOnly: true });
});
test("a call goes only to who asked, once in ten minutes, never in an exam, and not at all before it is set up", async () => {
  const calls = () => out.filter((o) => o.to === at.calls).map((o) => o.body.numbers), ravi = await make("Ravi Das"); await Batch.updateOne({ _id: id }, { $push: { students: ravi.id } } as object);
  await post({ kind: "off" }); expect(calls()).toEqual(["9876543210"]); await post({ kind: "off" }); expect(calls()).toEqual([]); expect(hosts()).toContain(at.telegram);
  await mongoose.connection.collection("ratelimits").deleteMany({}); me = ravi;
  for (const bad of ["12345", "5876543210", "+1 415 555 0100", "98765 4321x"]) expect(await saveCallNumber({ number: bad })).toMatchObject({ ok: false });
  expect(await saveCallNumber({ number: "+91 98765-00001" })).toMatchObject({ ok: true }); expect((await CallNumber.findById(ravi.id).lean<{ number: string }>())!.number).toBe("9876500001");
  me = teacher; expect(await saveCallNumber({ number: "9876500002" })).toMatchObject({ ok: false });
  const exam = (await Exam.create({ title: "E", subject: "S", duration: 60, startDate: new Date(), teacherId: teacher.id, status: "published", batches: [id], class: "x" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ examId: exam._id, studentId: asha.id, status: "in-progress", startedAt: new Date(), answers: [] } as object); await post({ kind: "off" }); expect(calls()).toEqual(["9876500001"]);
  await mongoose.connection.collection("ratelimits").deleteMany({}); me = ravi; expect(await forgetCallNumber()).toMatchObject({ ok: true }); await post({ kind: "off" }); expect(calls()).toEqual([]);
  await Attempt.deleteMany({}); vi.stubEnv("FAST2SMS_VOICE_FILE", ""); await post({ kind: "off" }); expect(calls()).toEqual([]); me = ravi; expect(await saveCallNumber({ number: "9876500001" })).toMatchObject({ ok: false });
});
test("a student sees what is new when they open CodeCitadel, until they open that class", async () => {
  const stranger = await make("Dev Shah"), other = new Types.ObjectId(); await Batch.collection.insertOne({ _id: other, name: "React", code: String(other), teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(asha.id)], lectures: [] } as never);
  expect(await classNews(asha)).toEqual({ unread: 0, news: [] }); await post({ kind: "casual", message: "Bring a pen" }); await post({ id: String(other), kind: "resource", message: "Read this" });
  await Announcement.create({ title: "Python is live", message: "Live", batchId: id, createdBy: teacher.id, liveMeta: { sessionId: new Types.ObjectId(), status: "live" } } as object);
  await Announcement.collection.insertOne({ title: "Old", message: "Old", batchId: new Types.ObjectId(id), createdBy: new Types.ObjectId(teacher.id), createdAt: new Date(Date.now() - 8 * 86_400_000) } as never);
  expect(await classNews(asha)).toMatchObject({ unread: 2, news: [{ className: "React", kind: "resource", text: "Read this" }, { classId: id, className: "Python", kind: "casual", text: "Bring a pen", from: { name: "Kavita Joshi" } }] });
  expect((await classNews(asha, new Date(Date.now() + 120_000)))).toEqual({ unread: 2, news: [] }); for (const u of [stranger, teacher]) expect(await classNews(u)).toEqual({ unread: 0, news: [] });
  const newest = (await Announcement.findOne({ batchId: id, kind: "casual" }).lean<AnnouncementDoc>())!.createdAt; expect(await newInClass(asha.id, id, newest)).toBe(true);
  me = stranger; expect(await sawClass({ id })).toMatchObject({ ok: false }); expect(await Member.countDocuments()).toBe(0);
  me = asha; expect(await sawClass({ id })).toMatchObject({ ok: true }); expect(await unreadInClasses(asha)).toBe(1); expect(await newInClass(asha.id, id, newest)).toBe(false);
  await post({ kind: "casual", message: "One more" }); expect(await unreadInClasses(asha)).toBe(2);
  // A class that moved comes before anything newer.
  await post({ kind: "timing" }); await post({ kind: "casual", message: "And a cap" }); expect((await classNews(asha))!.news.map((n) => n.text)).toEqual(["Class is at 6 pm today", "And a cap", "One more"]);
  await post({ kind: "off", message: "No class today" }); expect((await classNews(asha))!.news.map((n) => n.kind)).toEqual(["off", "timing", "casual"]);
  // Nothing may pop up over an exam.
  const exam = (await Exam.create({ title: "E", subject: "S", duration: 60, startDate: new Date(), teacherId: teacher.id, status: "published", batches: [id], class: "x" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ examId: exam._id, studentId: asha.id, status: "in-progress", startedAt: new Date(), answers: [] } as object); expect(await classNews(asha)).toBeNull();
});
test("the type shows in the class and on the home screen", async () => {
  await post({ kind: "timing" }); me = asha; expect((await view(["classes", id], new URLSearchParams()) as { posts: { kind?: string }[] }).posts[0]!.kind).toBe("timing");
  expect((await studentCards(asha, await studentHome(asha))).find((c) => c.kind === "notice")).toMatchObject({ className: "Python · Class Timing", text: "Class is at 6 pm today" });
  // A phone app from before Class Off closes on a type it doesn't know, so it is told "timing". A newer one reads `off`.
  await post({ kind: "off" }); me = asha; expect((await view(["classes", id], new URLSearchParams()) as { posts: object[] }).posts[0]).toMatchObject({ kind: "timing", off: true });
});
