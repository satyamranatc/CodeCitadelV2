import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Batch, ChatMessage, ChatPhoto, Exam, Member, PostImage, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { GET as community } from "@/app/api/community/image/[id]/route";
import { GET } from "@/app/api/messages/photo/[id]/route";
import { follow } from "@/server/actions/community";
import * as act from "@/server/actions/messages";
import { dropOldChatPhotos } from "@/server/chat-photos";
import { chatRows, chatWith, inWords, reportedMessages } from "@/server/messages";

let me: ReadyUser, verdict: { ok: boolean; why: string } | null = { ok: true, why: "" };
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, groqConfigured: () => false, screenText: async () => ({ ok: true, why: "" }), screenPhoto: async () => verdict }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePollingUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri; delete process.env.CLOUDINARY_URL;
/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; if (role === "student") await klass(String(u._id)); return { id: String(u._id), name, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const bytes = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]), image = { data: bytes.toString("base64"), width: 640, height: 480 };
const sendPhoto = (from: ReadyUser, to: ReadyUser, text = "") => as(from, () => act.sendMessage({ id: to.id, text, image }));
const look = (who: ReadyUser, id: string, by = GET as (r: Request, c: never) => Promise<Response>) => as(who, () => by(new Request("http://localhost/x"), { params: Promise.resolve({ id }) } as never));
const newest = async () => { const m = (await ChatMessage.findOne({ image: { $exists: true } }).sort({ _id: -1 }).lean())!; return { m: String(m._id), p: String(m.image!.id) }; };
let asha: ReadyUser, ravi: ReadyUser, zoya: ReadyUser, teacher: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { verdict = { ok: true, why: "" }; [asha, ravi, zoya, teacher] = await Promise.all([make("student", "Asha Rao"), make("student", "Ravi Jain"), make("student", "Zoya Khan"), make("teacher", "Meera Shah")]); await as(asha, () => follow({ id: ravi.id, on: true })); await as(ravi, () => follow({ id: asha.id, on: true })); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a photo reaches the other person, with or without words", async () => {
  expect(await sendPhoto(asha, ravi)).toMatchObject({ ok: true, data: { messages: [{ mine: true, text: "", image: { width: 640, height: 480 } }] } });
  expect((await chatRows(ravi))[0]).toMatchObject({ last: "Photo", unread: 1 });
  await sendPhoto(asha, ravi, "My error"); expect((await chatRows(ravi))[0]!.last).toBe("My error");
  const { p } = await newest(), r = await look(ravi, p);
  expect(r.status).toBe(200); expect(r.headers.get("content-type")).toBe("image/jpeg"); expect(Buffer.from(await r.arrayBuffer()).equals(bytes)).toBe(true);
  expect(inWords(await chatWith(ravi, asha.id))!.messages.map((m) => m.text)).toEqual(["[Photo: open the website to see it]", "[Photo: open the website to see it] My error"]);
});
test("nobody outside the chat can open it, staff included, and it isn't among the community's photos", async () => {
  await sendPhoto(asha, ravi); const { p } = await newest();
  for (const who of [zoya, teacher]) expect((await look(who, p)).status).toBe(404);
  expect((await look(ravi, p, community as never)).status).toBe(404); expect(await PostImage.countDocuments()).toBe(0);
  expect((await look(ravi, "nonsense")).status).toBe(404);
});
test("an unsafe, unchecked or broken photo is never kept", async () => {
  const before = await ChatPhoto.countDocuments();
  verdict = { ok: false, why: "sexual" }; expect((await sendPhoto(asha, ravi)).ok).toBe(false); expect((await Member.findById(asha.id).lean())!.strikes).toHaveLength(1);
  verdict = null; expect((await sendPhoto(asha, ravi)).ok).toBe(false);
  verdict = { ok: true, why: "" }; me = asha;
  expect((await act.sendMessage({ id: ravi.id, image: { ...image, data: Buffer.alloc(300, 1).toString("base64") } })).ok).toBe(false);
  expect((await act.sendMessage({ id: ravi.id, text: "  " })).ok).toBe(false); expect((await sendPhoto(asha, zoya)).ok).toBe(false);
  expect(await ChatPhoto.countDocuments()).toBe(before); expect((await chatWith(ravi, asha.id))!.messages).toEqual([]);
  // Off topic is no reason in a private chat.
  verdict = { ok: false, why: "off" }; expect((await sendPhoto(asha, ravi)).ok).toBe(true);
});
test("taking it back deletes the photo itself", async () => {
  await sendPhoto(asha, ravi); const { m, p } = await newest();
  await as(asha, () => act.takeBack({ id: m })); expect((await look(ravi, p)).status).toBe(404); expect(await ChatPhoto.findById(p)).toBeNull();
});
test("a reported photo stays for the staff until they close the report", async () => {
  await sendPhoto(asha, ravi); const { m, p } = await newest(); await as(ravi, () => act.reportMessage({ id: m })); await as(asha, () => act.takeBack({ id: m }));
  expect((await look(ravi, p)).status).toBe(404); expect((await look(teacher, p)).status).toBe(200); expect((await look(zoya, p)).status).toBe(404);
  const r = (await reportedMessages(teacher)).find((x) => x.author.id === asha.id)!; expect(r.image).toMatchObject({ id: p });
  await as(teacher, () => act.closeReport({ id: r.id })); expect(await ChatPhoto.findById(p)).toBeNull();
});
test("photos close during an exam, and auto-delete after 6 hours", async () => {
  await sendPhoto(asha, ravi); const { p } = await newest(), examId = new Types.ObjectId();
  await Exam.collection.insertOne({ _id: examId, title: "T", duration: 60, kind: "exam" } as never); await Attempt.collection.insertOne({ examId, studentId: new Types.ObjectId(ravi.id), status: "in-progress", startedAt: new Date() } as never);
  expect((await look(ravi, p)).status).toBe(404); expect((await look(asha, p)).status).toBe(200);
  const oldAt = new Date(Date.now() - 6 * 3_600_000 - 60_000);
  await ChatMessage.collection.updateMany({}, { $set: { createdAt: oldAt } });
  await ChatPhoto.collection.updateOne({ _id: new Types.ObjectId(p) }, { $set: { createdAt: oldAt } });
  expect((await look(asha, p)).status).toBe(404);
  await dropOldChatPhotos(); expect(await ChatPhoto.findById(p)).toBeNull();
});
