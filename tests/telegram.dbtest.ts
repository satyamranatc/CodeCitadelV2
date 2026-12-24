import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { POST } from "@/app/api/integrations/telegram/route";
import { Batch, TelegramLink, TelegramSend, TelegramUse, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { connectUrl, hookSecret, MONTH_MOST, readConnect } from "@/lib/telegram";
import type { Role } from "@/lib/types";
import { disconnectTelegram, sendTelegram } from "@/server/actions/telegram";
import { reserve, usedThisMonth } from "@/server/telegram";

let me: ReadyUser, jobs: Promise<unknown>[] = [], sent: { chat: string; text: string }[] = [], blocked: string[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve(f())) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, requireUser: who, requirePermission: who };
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
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => { const b = JSON.parse(init.body); if (blocked.includes(b.chat_id)) return Response.json({ ok: false, description: "Forbidden: bot was blocked by the user" }, { status: 403 }); sent.push({ chat: b.chat_id, text: b.text }); return Response.json({ ok: true }); });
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
  const both = await Promise.allSettled([reserve(600), reserve(600)]); expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  await reserve(MONTH_MOST - 600); me = admin; expect(await sendTelegram({ batch: null, text: "Hi" })).toMatchObject({ ok: false, message: expect.stringContaining("0 of this month's 1000") }); expect(sent).toEqual([]);
  expect((await TelegramUse.find().lean()).length).toBe(1); me = asha; await disconnectTelegram(); expect(await chatOf(asha)).toBeUndefined();
});
