import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { POST as act } from "@/app/api/app/do/route";
import type * as A from "@/lib/app-api";
import { dropToken, hashOf } from "@/lib/app-token";
import { AppSession, Attempt, Batch, Course, Device, Exam, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { postAnnouncement, returnWork, saveClasswork } from "@/server/actions/classes";
import { publishCourse } from "@/server/actions/courses";
import { sendMessage } from "@/server/actions/messages";
import { view } from "@/server/app-views";
import { sendPush } from "@/server/push";

let me: ReadyUser, jobs: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve(f())) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", needsName: () => false, requirePageUser: who, getUser: async () => me, requireUser: who, requirePollingUser: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: `${role} person`, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: `${role} person`, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const phone = (n: string) => `ExponentPushToken[${n}]`;
const call = async (u: ReadyUser, name: string, input: unknown, bearer = `key-${u.id}`) => { me = u; return (await act(new Request("http://x/api/app/do", { method: "POST", headers: { authorization: `Bearer ${bearer}` }, body: JSON.stringify({ name, input }) }))).json(); };
interface Sent { to: string; title: string; body: string; data: { href: string }; channelId: string; tag?: string }
let sent: Sent[], gone: string[], lost: string[], asha: ReadyUser, ravi: ReadyUser, teacher: ReadyUser, batch: string;
const settle = async () => { while (jobs.length) await Promise.all(jobs.splice(0)); };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => {
  [asha, ravi, teacher] = await Promise.all([make("student"), make("student"), make("teacher")]); await Device.deleteMany({}); sent = []; gone = []; lost = []; jobs = [];
  const id = new Types.ObjectId(); batch = String(id);
  await Batch.collection.insertOne({ _id: id, name: "Python", code: batch, teacherId: new Types.ObjectId(teacher.id), students: [asha.id, ravi.id].map((s) => new Types.ObjectId(s)), lectures: [] } as never);
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    const b = JSON.parse(init.body);
    if (url.endsWith("getReceipts")) return Response.json({ data: Object.fromEntries((b.ids as string[]).map((i) => [i, lost.includes(i) ? { status: "error", details: { error: "DeviceNotRegistered" } } : { status: "ok" }])) });
    sent.push(...b); return Response.json({ data: (b as Sent[]).map((m) => (gone.includes(m.to) ? { status: "error", details: { error: "DeviceNotRegistered" } } : { status: "ok", id: `r-${m.to}` })) });
  });
  for (const u of [asha, ravi, teacher]) await AppSession.create({ _id: hashOf(`key-${u.id}`), user: u.id, verified: true, kind: "token", challenge: "", expiresAt: new Date(Date.now() + 60_000) } as object);
  for (const [u, n] of [[asha, "asha"], [ravi, "ravi"]] as const) expect(await call(u, "setPhone", { token: phone(n), on: true })).toEqual({ ok: true });
});
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a phone belongs to whoever signed in last, and stops when they sign out", async () => {
  await call(ravi, "setPhone", { token: phone("asha"), on: true }); await sendPush([asha.id], { title: "a", body: "b", href: "/", channel: "reminders" }); expect(sent).toHaveLength(0);
  await sendPush([ravi.id, ravi.id], { title: "a", body: "b", href: "/", channel: "reminders" }); expect(sent.map((s) => s.to).sort()).toEqual([phone("asha"), phone("ravi")]);
  expect(await Device.countDocuments({ session: hashOf(`key-${ravi.id}`) })).toBe(2); await AppSession.updateOne({ _id: hashOf(`key-${ravi.id}`) }, { expiresAt: new Date(0) }); sent = []; await sendPush([ravi.id], { title: "a", body: "b", href: "/", channel: "reminders" }); expect(sent).toHaveLength(0); await dropToken(`key-${ravi.id}`); expect(await Device.countDocuments({ user: ravi.id })).toBe(0);
  expect((await call(asha, "setPhone", { token: "https://evil.com", on: true })).ok).not.toBe(true);
  await call(asha, "setPhone", { token: phone("x"), on: true }); await call(ravi, "setPhone", { token: phone("x"), on: false }); expect(await Device.exists({ _id: phone("x") })).toBeTruthy();
});
test("class news reaches the class once, and not the teacher", async () => {
  await as(teacher, () => postAnnouncement({ id: batch, message: "No class tomorrow" })); await settle(); expect(sent.map((s) => [s.title, s.body, s.data.href])).toEqual(Array(2).fill(["Python", "No class tomorrow", `/classes/${batch}`])); sent = [];
  const work = { id: batch, type: "assignment", title: "Lists", status: "draft", links: [] }, r = await as(teacher, () => saveClasswork(work)); await settle(); expect(sent).toHaveLength(0);
  const id = r.ok ? r.data!.id : "", go = () => as(teacher, () => saveClasswork({ ...work, classworkId: id, status: "published" }));
  await go(); await go(); await settle(); expect(sent).toHaveLength(2); expect(sent[0]).toMatchObject({ title: "New assignment", channelId: "reminders" }); sent = [];
  await as(teacher, () => returnWork({ id: batch, classworkId: id, studentId: asha.id, grade: null, feedback: "" })); await settle(); expect(sent.map((s) => s.to)).toEqual([phone("asha")]);
});
test("a message says who wrote, never what", async () => {
  await call(teacher, "setPhone", { token: phone("t"), on: true }); await as(teacher, () => sendMessage({ id: asha.id, text: "Your secret marks" })); await settle();
  expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ to: phone("asha"), title: teacher.name, channelId: "messages", data: { href: `/messages/${teacher.id}` } }); expect(JSON.stringify(sent)).not.toContain("secret");
  expect(await as(asha, () => view(["messages"], new URLSearchParams()))).toMatchObject({ shut: null, rows: [{ unread: 1, person: { id: teacher.id } }] } satisfies DeepPartial<A.Chats>);
  expect(await as(asha, () => view(["messages", teacher.id], new URLSearchParams()))).toMatchObject({ messages: [{ text: "Your secret marks", mine: false }], shut: "" });
});
test("nobody is disturbed in an exam", async () => {
  const exam = (await Exam.create({ title: "E", subject: "S", duration: 60, startDate: new Date(), teacherId: teacher.id, status: "published", batches: [batch], class: "x" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ examId: exam._id, studentId: asha.id, status: "in-progress", startedAt: new Date(), answers: [] } as object);
  await as(teacher, () => postAnnouncement({ id: batch, message: "Hi" })); await settle(); expect(sent.map((s) => s.to)).toEqual([phone("ravi")]);
});
test("phones without the app any more are forgotten", async () => {
  const p = { title: "a", body: "b", href: "/", channel: "reminders" } as const; gone = [phone("ravi")];
  await sendPush([asha.id, ravi.id], p); expect(await Device.distinct("_id")).toEqual([phone("asha")]);
  lost = [`r-${phone("asha")}`]; sent = []; await sendPush([asha.id], p); expect(sent).toHaveLength(0); expect(await Device.countDocuments()).toBe(0);
});
test("a course is announced the first time only, and reaches the app with its diagram", async () => {
  const made = (await Course.create({ author: teacher.id, topic: "Git", title: "Git from zero", lessons: [{ id: "aaaa1111", title: "One", section: "", video: "M7lc1UVf-VE", seconds: 9, notes: "## Hi\n```diagram\nA -> B: go\n```\n? Why\n= So", links: [] }] } as object)) as unknown as { _id: Types.ObjectId }, id = String(made._id);
  for (const on of [true, false, true]) await as(teacher, () => publishCourse({ id, on })); await settle();
  expect(sent.filter((s) => s.to === phone("asha")).map((s) => s.title)).toEqual(["New course: Git from zero"]);
  const l = (await as(asha, () => view(["courses", id, "aaaa1111"], new URLSearchParams()))) as A.Lesson;
  expect(l.notes.map((n) => n.t)).toEqual(["h2", "graph", "ask"]); expect(l.notes[1]).toMatchObject({ plan: { says: "A to B, go" } }); expect(l.video).toBe("M7lc1UVf-VE");
  expect(await call(asha, "markLesson", { id, lesson: "aaaa1111", on: true })).toMatchObject({ ok: true, data: { percent: 100 } });
  expect(await as(asha, () => view(["courses"], new URLSearchParams()))).toMatchObject([{ title: "Git from zero", mine: { percent: 100 } }]);
});
type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;
