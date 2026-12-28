import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { POST } from "@/app/api/integrations/telegram/route";
import { Announcement, Attempt, Batch, CallNumber, ClassFile, Exam, TelegramLink, TelegramSend, TelegramUse, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { connectUrl, hookSecret, MONTH_MOST, readConnect, telegramReady } from "@/lib/telegram";
import type { Role } from "@/lib/types";
import { postAnnouncement } from "@/server/actions/classes";
import { askForNumbers, disconnectTelegram, sendTelegram } from "@/server/actions/telegram";
import { GET as ask } from "@/app/api/telegram/route";
import { mustConnect, reserve, usedThisMonth } from "@/server/telegram";

let me: ReadyUser, jobs: Promise<unknown>[] = [], sent: { chat: string; text: string; button?: { text: string; url: string }; asks?: boolean }[] = [], blocked: string[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve(f())) }));
vi.hoisted(() => { process.env.APP_BASE_URL = "https://site.example"; });
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: who, requirePermission: who, requirePollingUser: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri; process.env.TELEGRAM_BOT_TOKEN = "1:made-up"; process.env.TELEGRAM_BOT_NAME = "@sample_bot";
const make = async (role: Role) => { const u = (await User.create({ name: `Asha ${role}`, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const code = (u: ReadyUser, now?: number) => new URL(connectUrl(u.id, now)).searchParams.get("start")!;
const write = (chat: number, text: string, { secret = hookSecret(), type = "private" } = {}) => POST(new Request("http://x", { method: "POST", headers: { "x-telegram-bot-api-secret-token": secret }, body: JSON.stringify({ message: { text, chat: { id: chat, type } } }) }));
const chatOf = async (u: ReadyUser) => (await TelegramLink.findById(u.id).lean())?.chat;
let admin: ReadyUser, asha: ReadyUser, ravi: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); jobs = []; sent = []; blocked = []; [admin, asha, ravi] = await Promise.all([make("admin"), make("student"), make("student")]);
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => { const b = JSON.parse(init.body); if (blocked.includes(b.chat_id)) return Response.json({ ok: false, description: "Forbidden: bot was blocked by the user" }, { status: 403 }); sent.push({ chat: b.chat_id, text: b.text, ...(b.reply_markup?.inline_keyboard && { button: b.reply_markup.inline_keyboard[0][0] }), ...(b.reply_markup?.keyboard && { asks: b.reply_markup.keyboard[0][0].request_contact }) }); return Response.json({ ok: true }); });
});
afterAll(async () => { vi.unstubAllGlobals(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a link belongs to one person, fits Telegram's rules, runs out, and can't be changed", () => {
  const c = code(asha); expect(c).toMatch(/^[\w-]{1,64}$/); expect(connectUrl(asha.id)).toMatch(/^https:\/\/t\.me\/sample_bot\?start=/); expect(readConnect(c)).toBe(asha.id);
  expect(readConnect(c, Date.now() + 7 * 3600_000)).toBeNull();
  const forged = Buffer.from(c, "base64url"); forged.write(ravi.id, 0, 12, "hex"); expect(readConnect(forged.toString("base64url"))).toBeNull(); expect(readConnect("")).toBeNull(); expect(readConnect("hello")).toBeNull();
});
test("Start connects, a second account takes the chat over, and Stop ends it", async () => {
  await write(7, `/start ${code(asha)}`); expect(await chatOf(asha)).toBe("7"); expect(sent.at(-1)!.text).toContain("You're connected");
  await write(7, `/start ${code(ravi)}`); expect(await chatOf(asha)).toBeUndefined(); expect(await chatOf(ravi)).toBe("7");
  await write(7, "/stop"); expect(await TelegramLink.countDocuments()).toBe(0);
  await write(7, `/start ${code(asha, Date.now() - 7 * 3600_000)}`); expect(await TelegramLink.countDocuments()).toBe(0); expect(sent.at(-1)!.text).toContain("too old");
});
describe("the number for calls", () => {
  const share = (chat: number, phone: string, { owner = chat, secret = hookSecret(), type = "private" } = {}) => POST(new Request("http://x", { method: "POST", headers: { "x-telegram-bot-api-secret-token": secret }, body: JSON.stringify({ message: { contact: { phone_number: phone, user_id: owner }, from: { id: chat }, chat: { id: chat, type } } }) }));
  const numberOf = async (u: ReadyUser) => (await CallNumber.findById(u.id).lean<{ number: string }>())?.number, waits = async (u: ReadyUser) => { me = u; return (await (await ask(new Request("http://x/api/telegram"))).json()) as object; };
  beforeEach(() => { vi.stubEnv("FAST2SMS_API_KEY", "made-up"); vi.stubEnv("FAST2SMS_VOICE_FILE", "30023"); }); afterEach(() => { vi.unstubAllEnvs(); });
  test("Start asks a student for it, one tap turns calls on, and nothing asks again", async () => {
    await write(7, `/start ${code(asha)}`); expect(sent.at(-1)).toMatchObject({ asks: true, text: expect.stringContaining("Share my number") }); expect(await numberOf(asha)).toBeUndefined(); expect(await waits(asha)).toEqual({ connected: true, share: true });
    await share(7, "919876543210"); expect(await numberOf(asha)).toBe("9876543210"); expect(sent.at(-1)!.text).toContain("Calls are on for 98765 43210"); expect(await waits(asha)).toEqual({ connected: true });
    await write(7, "hello"); expect(sent.at(-1)!.asks).toBeUndefined(); await write(7, `/start ${code(asha)}`); expect(sent.at(-1)!.asks).toBeUndefined();
    // A new number takes the old one's place, and Stop ends the calls with the messages.
    await share(7, "+91 90000 00001"); expect(await numberOf(asha)).toBe("9000000001"); await write(7, "/stop"); expect(await CallNumber.countDocuments()).toBe(0);
  });
  test("nobody can sign somebody else up, and only Telegram can say it was tapped", async () => {
    await write(7, `/start ${code(asha)}`);
    await share(7, "919876543210", { owner: 8 }); expect(sent.at(-1)).toMatchObject({ asks: true, text: expect.stringContaining("somebody else's") });
    expect((await share(7, "919876543210", { secret: "guess" })).status).toBe(401); await share(7, "919876543210", { type: "group" }); await share(9, "919876543210"); expect(sent.at(-1)!.text).toContain("Connect Telegram"); await share(7, "14155550100"); expect(sent.at(-1)!.text).toContain("Indian mobile");
    expect(await CallNumber.countDocuments()).toBe(0);
  });
  test("staff aren't asked or called, and nobody is before calls are set up", async () => {
    const teacher = await make("teacher"); await write(5, `/start ${code(teacher)}`); expect(sent.at(-1)!.asks).toBeUndefined(); await share(5, "919876543210"); expect(await CallNumber.countDocuments()).toBe(0);
    vi.stubEnv("FAST2SMS_VOICE_FILE", ""); await write(7, `/start ${code(asha)}`); expect(sent.at(-1)!.asks).toBeUndefined(); await share(7, "919876543210"); expect(await CallNumber.countDocuments()).toBe(0); expect(await waits(asha)).toEqual({ connected: true });
  });
  test("the office asks those who connected earlier, once, and only who has no number", async () => {
    const teacher = await make("teacher"); await TelegramLink.create([[asha, "1"], [ravi, "2"], [teacher, "3"]].map(([u, chat]) => ({ _id: (u as ReadyUser).id, chat, at: new Date() })) as never); await CallNumber.create({ _id: ravi.id, number: "9876543210" } as object);
    me = teacher; expect(await askForNumbers()).toMatchObject({ ok: false }); expect(sent).toEqual([]);
    me = admin; expect(await askForNumbers()).toMatchObject({ ok: true, message: "Asking 1 student" }); await Promise.all(jobs); expect(sent).toEqual([{ chat: "1", text: expect.stringContaining("Share my number"), asks: true }]); expect(await usedThisMonth()).toBe(1);
    await share(1, "919000000002"); expect(await numberOf(asha)).toBe("9000000002"); expect(await askForNumbers()).toMatchObject({ ok: false });
  });
});
test("only Telegram is listened to, and never in a group", async () => {
  expect((await write(7, `/start ${code(asha)}`, { secret: "guess" })).status).toBe(401); await write(-7, `/start ${code(asha)}`, { type: "group" });
  expect((await POST(new Request("http://x", { method: "POST", headers: { "x-telegram-bot-api-secret-token": hookSecret() }, body: "not json" }))).status).toBe(200);
  expect(await TelegramLink.countDocuments()).toBe(0); expect(sent).toEqual([]);
});
test("a message goes to everyone or one class, and whoever blocked the bot is let go and not counted", async () => {
  await TelegramLink.create([{ _id: asha.id, chat: "1", at: new Date() }, { _id: ravi.id, chat: "2", at: new Date() }] as never);
  const id = new Types.ObjectId(); await Batch.collection.insertOne({ _id: id, name: "Python", code: "p", teacherId: new Types.ObjectId(admin.id), students: [new Types.ObjectId(asha.id)], lectures: [] } as never);
  me = admin; expect(await sendTelegram({ batch: String(id), text: "Class at 5" })).toMatchObject({ ok: true }); await Promise.all(jobs); expect(sent).toEqual([{ chat: "1", text: "Class at 5" }]);
  blocked = ["2"]; await sendTelegram({ batch: null, text: "Holiday" }); await Promise.all(jobs);
  expect(await TelegramSend.findOne({ text: "Holiday" }).lean()).toMatchObject({ people: 2, sent: 1, done: true, to: "Everyone" }); expect(await chatOf(ravi)).toBeUndefined(); expect(await usedThisMonth()).toBe(2);
});
test("only the admin sends, and the month's limit holds even when two send at once", async () => {
  await TelegramLink.create({ _id: asha.id, chat: "1", at: new Date() } as never);
  for (const u of [asha, await make("teacher")]) { me = u; expect((await sendTelegram({ batch: null, text: "Hi" })).ok).toBe(false); }
  const both = await Promise.allSettled([reserve(MONTH_MOST * 0.6), reserve(MONTH_MOST * 0.6)]); expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  await reserve(MONTH_MOST * 0.4); me = admin; expect(await sendTelegram({ batch: null, text: "Hi" })).toMatchObject({ ok: false, message: expect.stringContaining("0 of this month's 10,000") }); expect(sent).toEqual([]);
  expect((await TelegramUse.find().lean()).length).toBe(1); me = asha; await disconnectTelegram(); expect(await chatOf(asha)).toBeUndefined();
});
describe("an announcement", () => {
  let id: string, teacher: ReadyUser;
  const post = async (message: string, files: string[] = []) => { me = teacher; const r = await postAnnouncement({ id, message, files, kind: "timing" }); await Promise.all(jobs); return r; };
  beforeEach(async () => {
    vi.stubEnv("RESEND_API_KEY", ""); teacher = await make("teacher"); const cls = new Types.ObjectId(), [quiet, elsewhere] = await Promise.all([make("student"), make("student")]); id = String(cls);
    await Batch.collection.insertOne({ _id: cls, name: "Python", code: "p", teacherId: new Types.ObjectId(teacher.id), students: [asha, ravi, quiet].map((u) => new Types.ObjectId(u.id)), lectures: [] } as never);
    await TelegramLink.create([[asha, "1"], [ravi, "2"], [elsewhere, "3"]].map(([u, chat]) => ({ _id: (u as ReadyUser).id, chat, at: new Date() })) as never);
  });
  afterEach(() => vi.unstubAllEnvs());
  test("reaches those of the class who connected, says who wrote it, and is kept nowhere else", async () => {
    expect((await post("No class tomorrow")).ok).toBe(true);
    const said = { text: "Python · Class Timing, from teacher\n\nNo class tomorrow", button: { text: "Open class", url: `https://site.example/classes/${id}` } };
    expect(sent.sort((a, b) => a.chat.localeCompare(b.chat))).toEqual([{ chat: "1", ...said }, { chat: "2", ...said }]); expect(await usedThisMonth()).toBe(2); expect(await TelegramSend.countDocuments()).toBe(0);
  });
  test("says what is with it, and a long one is cut without breaking an emoji", async () => {
    const f = new Types.ObjectId(); await ClassFile.collection.insertOne({ _id: f, batch: new Types.ObjectId(id), owner: new Types.ObjectId(teacher.id), kind: "pdf", name: "notes.pdf", bytes: 10, posted: false, at: new Date() } as never);
    expect(await post("Read this", [String(f)])).toMatchObject({ ok: true }); expect(sent[0]!.text).toContain("Read this\n\nShared notes.pdf");
    for (const pad of ["", "a"]) { sent = []; expect((await post(pad + "😀".repeat(1990))).ok).toBe(true); expect(sent[0]!.text.length).toBeLessThan(4096); expect(sent[0]!.text).toMatch(/😀…$/u); expect(sent[0]!.text).not.toMatch(/\p{Cs}/u); }
  });
  test("leaves out who is in an exam or blocked the bot, and is still posted when the month is used up", async () => {
    const exam = (await Exam.create({ title: "E", subject: "S", duration: 60, startDate: new Date(), teacherId: teacher.id, status: "published", batches: [id], class: "x" } as object)) as unknown as { _id: Types.ObjectId };
    await Attempt.collection.insertOne({ examId: exam._id, studentId: new Types.ObjectId(asha.id), status: "in-progress", startedAt: new Date(), answers: [] } as never);
    await post("One"); expect(sent.map((x) => x.chat)).toEqual(["2"]); blocked = ["2"]; await post("Two"); expect(await chatOf(ravi)).toBeUndefined(); expect(await chatOf(asha)).toBe("1"); expect(await usedThisMonth()).toBe(1);
    await Attempt.deleteMany({}); await reserve(MONTH_MOST - 1); sent = []; expect((await post("Three")).ok).toBe(true); expect(sent).toEqual([]); expect(await Announcement.countDocuments()).toBe(3);
  });
  test("goes nowhere until the bot is set up with its real username", async () => {
    for (const name of ["", "CodeCitadel"]) { vi.stubEnv("TELEGRAM_BOT_NAME", name); expect(telegramReady()).toBe(false); expect((await post("Hi")).ok).toBe(true); }
    expect(sent).toEqual([]); vi.stubEnv("TELEGRAM_BOT_NAME", "@codecitadel_bot"); expect(telegramReady()).toBe(true);
  });
});

test("every student is asked to connect until they have, and nobody else is", async () => {
  const asked = async (u: ReadyUser, qr = "") => { me = u; const r = await ask(new Request(`http://x/api/telegram${qr}`)); return { status: r.status, ...((await r.json()) as { connected?: boolean; wait?: boolean; url?: string; qr?: string }) }; };
  const [teacher, tester] = await Promise.all([make("teacher"), make("tester")]);
  for (const u of [admin, teacher, tester]) expect(await mustConnect(u)).toBe(false);
  expect(await mustConnect(asha)).toBe(true); expect((await asked(teacher)).status).not.toBe(200);
  const first = await asked(asha, "?qr"); expect(first).toMatchObject({ connected: false, qr: expect.stringContaining("<svg") }); expect((await asked(asha)).qr).toBeUndefined();
  // The link in the window is the student's own, and pressing Start with it ends the asking.
  const start = new URL(first.url!).searchParams.get("start")!; expect(readConnect(start)).toBe(asha.id); await write(77, `/start ${start}`);
  expect(await asked(asha)).toEqual({ status: 200, connected: true }); expect(await mustConnect(asha)).toBe(false); expect(await mustConnect(ravi)).toBe(true);
  // Not while an exam runs. After it, the asking goes on.
  const exam = await Exam.collection.insertOne({ title: "Loops", duration: 60, kind: "exam" }), one = await Attempt.collection.insertOne({ examId: exam.insertedId, studentId: new Types.ObjectId(ravi.id), status: "in-progress", startedAt: new Date() });
  expect(await asked(ravi)).toEqual({ status: 200, connected: false, wait: true }); await Attempt.collection.updateOne({ _id: one.insertedId }, { $set: { status: "submitted" } }); expect((await asked(ravi)).url).toBeTruthy();
  // Whoever writes Stop or disconnects is asked again, and without a bot nobody is.
  await write(77, "/stop"); expect(await mustConnect(asha)).toBe(true); vi.stubEnv("TELEGRAM_BOT_NAME", ""); expect(await mustConnect(asha)).toBe(false); vi.unstubAllEnvs();
});
