import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Batch, Chat, ChatMessage, ChatReport, Exam, Member, Presence, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { createPost, follow, replyTo } from "@/server/actions/community";
import * as act from "@/server/actions/messages";
import { feed, onePost } from "@/server/community";
import { blockedPeople, chatRows, chatWith, dropExpiredChats, aethriaFor, chatClasses, classPeople, findPeople, followingContacts, messagesShut, reportedMessages, unreadChats } from "@/server/messages";
import { needsClass } from "@/server/once";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, screenText: async () => ({ ok: true, why: "" }), screenPhoto: async () => ({ ok: true, why: "" }), askGroq: async () => ai }));
let ai: { text: string } | null = null;
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; if (role === "student") await klass(String(u._id)); return { id: String(u._id), name, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const friends = async (a: ReadyUser, b: ReadyUser) => { await as(a, () => follow({ id: b.id, on: true })); await as(b, () => follow({ id: a.id, on: true })); };
const write = (from: ReadyUser, to: ReadyUser, text = "Hello") => as(from, () => act.sendMessage({ id: to.id, text }));
let asha: ReadyUser, ravi: ReadyUser, zoya: ReadyUser, teacher: ReadyUser, admin: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { [asha, ravi, zoya, teacher, admin] = await Promise.all([make("student", "Asha Rao"), make("student", "Ravi Jain"), make("student", "Zoya Khan"), make("teacher", "Meera Shah"), make("admin", "Office")]); await friends(asha, ravi); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a message reaches the other person, is counted once and is cleared by reading", async () => {
  expect(await write(asha, ravi)).toMatchObject({ ok: true, data: { messages: [{ mine: true, text: "Hello" }], asking: false } });
  expect(await chatRows(ravi)).toMatchObject([{ person: { id: asha.id }, last: "Hello", mine: false, unread: 1, isNew: true }]);
  expect(await unreadChats(ravi)).toBe(1); expect(await unreadChats(asha)).toBe(0);
  await as(ravi, () => act.readChat({ id: asha.id })); expect(await unreadChats(ravi)).toBe(0);
  const seen = (await chatWith(ravi, asha.id))!; expect(seen).toMatchObject({ asking: true, messages: [{ mine: false }] });
  await write(ravi, asha, "Hi!"); expect((await chatWith(ravi, asha.id, { after: seen.messages[0]!.id }))!.messages.map((m) => m.text)).toEqual(["Hi!"]);
  expect((await chatWith(ravi, asha.id))!.asking).toBe(false);
});
test("AI tidies a message for staff only, sends nothing, and may not change a number or a link", async () => {
  const rough = "kal class 5 baje he, link https://meet.example.com/abc sab aana", tidy = (u: ReadyUser) => as(u, () => act.tidy({ text: rough }));
  ai = { text: "Kal class 5 baje hai. Sab aana: https://meet.example.com/abc" };
  expect(await tidy(teacher)).toMatchObject({ ok: true, data: ai.text }); expect(await ChatMessage.countDocuments({ from: teacher.id })).toBe(0);
  expect((await tidy(asha)).ok).toBe(false);
  const inHindi = "कल 4 बजे लिंक https://meet.example.com/ab-1 समय पर आना"; ai = { text: "कल 4 बजे, लिंक: https://meet.example.com/ab-1। समय पर आना।" };
  expect(await as(teacher, () => act.tidy({ text: inHindi }))).toMatchObject({ ok: true, data: "कल 4 बजे, लिंक: https://meet.example.com/ab-1 । समय पर आना।" });
  for (const text of ["Kal class 6 baje hai. https://meet.example.com/abc", "Kal class 5 baje hai.", "कल class 5 baje: https://meet.example.com/abc", "x".repeat(1001)]) { ai = { text }; expect((await tidy(teacher)).ok).toBe(false); }
});
test("nobody else can reach a chat", async () => {
  await write(asha, ravi, "Only for Ravi");
  const m = (await ChatMessage.findOne({ text: "Only for Ravi" }).lean())!, id = String(m._id);
  expect((await chatWith(zoya, asha.id))!.messages).toEqual([]); expect((await chatWith(teacher, ravi.id))!.messages).toEqual([]);
  expect(await chatRows(zoya)).toEqual([]); expect(await chatRows(admin)).toEqual([]);
  expect((await as(zoya, () => act.reportMessage({ id }))).ok).toBe(false); expect((await as(asha, () => act.reportMessage({ id }))).ok).toBe(false);
  await as(zoya, () => act.takeBack({ id })); await as(ravi, () => act.takeBack({ id }));
  expect(await ChatMessage.findById(id).lean()).toMatchObject({ text: "Only for Ravi" });
  for (const bad of ["x", `${asha.id}:${ravi.id}`, { $ne: null }]) expect((await as(zoya, () => act.sendMessage({ id: bad, text: "hi" }))).ok).toBe(false);
  expect(await chatWith(zoya, "nonsense")).toBeNull();
});
test("a stranger gets three messages until there is an answer, even when sent together", async () => {
  me = asha; const sent = await Promise.all(Array.from({ length: 8 }, (_, i) => act.sendMessage({ id: teacher.id, text: `Please ${i}` })));
  expect(sent.filter((r) => r.ok)).toHaveLength(3); expect((await chatWith(asha, teacher.id))!.shut).toMatch(/once Meera answers/);
  await write(teacher, asha, "Yes?"); expect((await write(asha, teacher)).ok).toBe(true);
  for (let i = 0; i < 5; i++) expect((await write(teacher, zoya, `Note ${i}`)).ok).toBe(true);
});
test("two students write only while both follow, and everyone else is open", async () => {
  expect((await write(asha, zoya)).ok).toBe(false); expect((await chatWith(asha, zoya.id))).toMatchObject({ follow: { mine: false, theirs: false }, shut: "You can chat once you and Zoya follow each other." });
  await as(asha, () => follow({ id: zoya.id, on: true })); expect((await write(asha, zoya)).ok).toBe(false); expect((await write(zoya, asha)).ok).toBe(false);
  expect((await chatWith(zoya, asha.id))!.shut).toBe("Asha follows you. Follow back to chat."); expect((await chatWith(asha, zoya.id))!.shut).toMatch(/follows you back/);
  await as(zoya, () => follow({ id: asha.id, on: true })); expect((await write(asha, zoya)).ok).toBe(true); expect((await chatWith(zoya, asha.id))!.follow).toBeNull();
  // Unfollowing stops new messages. What was said stays readable.
  await as(zoya, () => follow({ id: asha.id, on: false })); expect((await write(asha, zoya)).ok).toBe(false); expect((await chatWith(asha, zoya.id))!.messages).toHaveLength(1);
  expect((await write(zoya, teacher)).ok).toBe(true); expect((await write(teacher, ravi)).ok).toBe(true); expect((await write(admin, zoya)).ok).toBe(true);
});
test("a message that was taken back leaves no number behind, and the menu never counts a chat the list doesn't show", async () => {
  const last = async (from: ReadyUser, to: ReadyUser) => (await chatWith(from, to.id))!.messages.at(-1)!.id, back = async (from: ReadyUser, to: ReadyUser) => as(from, async () => act.takeBack({ id: await last(from, to) }));
  await write(asha, ravi); expect(await unreadChats(ravi)).toBe(1);
  await back(asha, ravi); expect(await chatRows(ravi)).toEqual([]); expect(await unreadChats(ravi)).toBe(0);
  // Two unread and one taken back leaves one. Taking back something that was read already changes nothing.
  await write(ravi, asha, "Hi"); await write(asha, ravi, "First"); await write(asha, ravi, "Second"); await back(asha, ravi); expect(await chatRows(ravi)).toMatchObject([{ last: "First", unread: 1 }]);
  await as(ravi, () => act.readChat({ id: asha.id })); expect((await write(asha, ravi, "Third")).ok).toBe(true); const read = (await chatWith(asha, ravi.id))!.messages.find((m) => m.text === "First")!.id;
  await as(asha, () => act.takeBack({ id: read })); expect(await chatRows(ravi)).toMatchObject([{ last: "Third", unread: 1 }]);
  // Numbers that were left behind before this was fixed go away by themselves: in an empty chat, and in one that was deleted.
  await Chat.updateOne({ people: ravi.id }, { $set: { last: null, [`unread.${ravi.id}`]: 1 } }); expect(await unreadChats(ravi)).toBe(0);
  await write(asha, ravi, "Fourth"); expect(await unreadChats(ravi)).toBe(1); await as(ravi, () => act.clearChat({ id: asha.id }));
  await Chat.updateOne({ people: ravi.id }, { $set: { [`unread.${ravi.id}`]: 1 } }); expect(await chatRows(ravi)).toEqual([]); expect(await unreadChats(ravi)).toBe(0);
  await write(asha, ravi, "Fifth"); expect(await unreadChats(ravi)).toBe(1); // and a new message counts again
});
test("a block stops both sides, hides posts and follows, and isn't given away", async () => {
  await write(asha, ravi); await write(ravi, asha);
  await as(asha, () => follow({ id: ravi.id, on: true }));
  const post = await as(ravi, () => createPost({ text: "Today I learnt #Python loops and wrote three programs" })); if (!post.ok) throw new Error(post.message);
  const postId = post.data!.id; expect((await onePost(postId, asha))?.id).toBe(postId);
  await write(ravi, asha, "One more");
  expect(await as(asha, () => act.setBlock({ id: ravi.id, on: true }))).toMatchObject({ ok: true });
  expect(await write(ravi, asha)).toMatchObject({ ok: false, message: "You can't message this person." }); expect((await write(asha, ravi)).ok).toBe(false);
  expect(await chatRows(asha)).toEqual([]); expect(await unreadChats(asha)).toBe(0);
  expect((await chatWith(asha, ravi.id))).toMatchObject({ blocked: true }); expect(await chatWith(ravi, asha.id)).toMatchObject({ blocked: false, shut: "You can’t message Asha." });
  expect((await feed(asha, {})).posts.some((p) => p.id === postId)).toBe(false); expect((await feed(teacher, {})).posts.some((p) => p.id === postId)).toBe(true); expect(await onePost(postId, asha)).toBeNull();
  expect((await as(asha, () => replyTo({ id: postId, text: "hi there" }))).ok).toBe(false); expect((await as(ravi, () => follow({ id: asha.id, on: true }))).ok).toBe(false);
  expect((await Member.findById(asha.id).lean())!.following).toEqual([]);
  expect((await findPeople(ravi, "Asha")).some((p) => p.id === asha.id)).toBe(false); expect((await blockedPeople(asha)).map((p) => p.id)).toEqual([ravi.id]); expect(await blockedPeople(ravi)).toEqual([]);
  // Only the one who blocked can undo it.
  await as(ravi, () => act.setBlock({ id: asha.id, on: false })); expect((await write(ravi, asha)).ok).toBe(false);
  await as(asha, () => act.setBlock({ id: ravi.id, on: false })); await friends(asha, ravi); expect((await write(ravi, asha)).ok).toBe(true);
});
test("messages close during an exam, for removed people, and stay polite", async () => {
  const examId = new Types.ObjectId();
  await Exam.collection.insertOne({ _id: examId, title: "T", duration: 60, kind: "exam" } as never);
  await Attempt.collection.insertOne({ examId, studentId: new Types.ObjectId(asha.id), status: "in-progress", startedAt: new Date() } as never);
  expect(await messagesShut(asha)).toBe("exam"); expect((await write(asha, ravi)).ok).toBe(false); expect((await as(asha, () => act.searchPeople({ words: "Ravi" }))).ok).toBe(false);
  await Member.updateOne({ _id: ravi.id }, { $set: { removed: true } }, { upsert: true });
  expect(await messagesShut(ravi)).toBe("removed"); expect((await write(ravi, zoya)).ok).toBe(false); expect((await write(zoya, ravi)).ok).toBe(false);
  await Member.updateOne({ _id: zoya.id }, { $set: { paused: true } }, { upsert: true }); expect((await write(zoya, teacher)).ok).toBe(false);
  expect((await write(teacher, admin, "you bitch")).ok).toBe(false); expect((await write(teacher, admin, " ".repeat(5))).ok).toBe(false); expect((await write(teacher, admin, "a".repeat(1001))).ok).toBe(false);
});
test("a report keeps a copy that staff can read and nobody can take back", async () => {
  await write(asha, ravi, "Before"); await write(ravi, asha, "Something nasty");
  const m = String((await ChatMessage.findOne({ text: "Something nasty" }).lean())!._id);
  expect((await as(asha, () => act.reportMessage({ id: m }))).ok).toBe(true); await as(asha, () => act.reportMessage({ id: m }));
  await as(ravi, () => act.takeBack({ id: m })); expect((await chatWith(asha, ravi.id))!).toMatchObject({ messages: [{ text: "Before" }], gone: [m] }); expect((await chatRows(asha))[0]!.last).toBe("Before");
  const [r, ...rest] = (await reportedMessages(teacher)).filter((x) => x.author.id === ravi.id); expect(rest).toEqual([]); expect(r).toMatchObject({ text: "Something nasty", by: { id: asha.id }, before: [{ mine: true, text: "Before" }] });
  expect(await reportedMessages(asha)).toEqual([]); expect((await as(asha, () => act.closeReport({ id: r!.id }))).ok).toBe(false);
  // A report about a teacher goes to the office, never to the teacher.
  await write(teacher, asha, "Come now"); const t = String((await ChatMessage.findOne({ text: "Come now" }).lean())!._id); await as(asha, () => act.reportMessage({ id: t }));
  expect((await reportedMessages(teacher)).some((x) => x.text === "Come now")).toBe(false); expect((await reportedMessages(admin)).some((x) => x.text === "Come now")).toBe(true); expect((await as(teacher, () => act.closeReport({ id: `${t}:${asha.id}` }))).ok).toBe(false);
  await as(teacher, () => act.closeReport({ id: r!.id })); expect(await ChatReport.findById(r!.id)).toBeNull();
});
test("deleting a chat empties it for one person only", async () => {
  await write(asha, ravi, "Old"); await as(asha, () => act.clearChat({ id: ravi.id }));
  expect(await chatRows(asha)).toEqual([]); expect((await chatWith(asha, ravi.id))!.messages).toEqual([]); expect((await chatWith(ravi, asha.id))!.messages).toHaveLength(1);
  await new Promise((r) => setTimeout(r, 5)); await write(ravi, asha, "New"); expect((await chatWith(asha, ravi.id))!.messages.map((m) => m.text)).toEqual(["New"]); expect(await Chat.countDocuments({ people: asha.id })).toBe(1);
});
test("search treats typed symbols as plain letters and leaves out people who can't be written to", async () => {
  expect(await findPeople(asha, ".*")).toEqual([]); expect((await findPeople(asha, "ravi")).some((p) => p.id === ravi.id)).toBe(true); expect(JSON.stringify(await findPeople(asha, "ravi"))).not.toContain("@");
  await User.create({ name: "Waiting Teacher", email: `${new Types.ObjectId()}@example.com`, role: "teacher", isApproved: false } as object); expect(await findPeople(asha, "Waiting")).toEqual([]);
});
test("a student who is in no class can read, but can't write to anyone or look up names", async () => {
  await Batch.deleteMany({ students: asha.id }); expect(await needsClass(asha)).toBe(true);
  for (const to of [ravi, teacher, admin]) expect(await write(asha, to)).toMatchObject({ ok: false, message: expect.stringMatching(/Join a class first/) });
  expect(await Chat.countDocuments({ people: asha.id })).toBe(0); expect(await as(asha, () => act.searchPeople({ words: "Ravi" }))).toMatchObject({ ok: false, message: expect.stringMatching(/Join a class first/) });
  expect(await aethriaFor(asha, [])).toBeNull();
  // Following isn't offered as the way in, and the office can still reach them.
  expect(await chatWith(asha, zoya.id)).toMatchObject({ noClass: true, follow: null, shut: expect.stringMatching(/Join a class first/) });
  expect((await write(teacher, asha, "Here is your class code")).ok).toBe(true); expect(await chatRows(asha)).toMatchObject([{ last: "Here is your class code", unread: 1 }]);
  expect((await chatWith(asha, teacher.id))!.messages.map((m) => m.text)).toEqual(["Here is your class code"]); expect((await write(asha, teacher)).ok).toBe(false);
  // Joining opens it at once, a class that has ended still counts, and leaving the last one closes it again.
  await klass(asha.id); expect((await write(asha, teacher, "Thank you")).ok).toBe(true); expect((await chatWith(asha, teacher.id))!.noClass).toBeUndefined();
  await Batch.updateOne({ students: asha.id }, { $set: { archivedAt: new Date() } }); expect((await write(asha, ravi)).ok).toBe(true);
  await Batch.updateOne({ students: asha.id }, { $pull: { students: asha.id } }); expect((await write(asha, ravi)).ok).toBe(false);
  for (const u of [teacher, admin]) expect(await needsClass(u)).toBe(false);
});
test("following someone doesn't put them in the list of chats, a message does", async () => {
  expect((await followingContacts(asha)).map((x) => x.person.id)).toEqual([ravi.id]); expect(await chatRows(asha)).toEqual([]);
  await write(asha, ravi); expect((await chatRows(asha)).map((r) => r.person.id)).toEqual([ravi.id]);
});
test("people you follow are offered for a new chat with accurate chat readiness and privacy", async () => {
  // Asha already mutually follows Ravi (from beforeEach); now Asha also follows Zoya (one-way) and Meera (teacher).
  await as(asha, () => follow({ id: zoya.id, on: true }));
  await as(asha, () => follow({ id: teacher.id, on: true }));
  const list = await followingContacts(asha);
  // Ready-to-chat contacts (Meera, Ravi) appear before one-way student follows (Zoya).
  expect(list.map((x) => ({ id: x.person.id, canChat: x.canChat }))).toEqual([
    { id: teacher.id, canChat: true },
    { id: ravi.id, canChat: true },
    { id: zoya.id, canChat: false },
  ]);
  // Blocking removes the person from the followed contacts list too.
  await as(asha, () => act.setBlock({ id: ravi.id, on: true }));
  expect((await followingContacts(asha)).some((x) => x.person.id === ravi.id)).toBe(false);
});
test("chat history automatically expires and deletes after 6 hours", async () => {
  await write(asha, ravi, "Temporary note");
  const oldAt = new Date(Date.now() - 6 * 3_600_000 - 60_000);
  await ChatMessage.collection.updateMany({}, { $set: { createdAt: oldAt } });
  await Chat.collection.updateMany({}, { $set: { "last.at": oldAt } });
  // Immediately hidden from threads, inbox list, and unread counts once past 6 hours.
  expect((await chatWith(ravi, asha.id))!.messages).toEqual([]);
  expect(await chatRows(ravi)).toEqual([]);
  expect(await unreadChats(ravi)).toBe(0);
  // Background sweep deletes expired message documents and clears stale chat metadata.
  const swept = await dropExpiredChats(true);
  expect(swept.messages).toBeGreaterThanOrEqual(1);
  expect(await ChatMessage.countDocuments({ text: "Temporary note" })).toBe(0);
});
test("online and offline presence status is reflected accurately in chats and following list", async () => {
  await write(asha, ravi, "Are you online?");
  // Neither Ravi nor Zoya has a recent heartbeat yet -> offline.
  expect((await chatRows(asha))[0]!.online).toBe(false);
  expect((await chatWith(asha, ravi.id))!.online).toBe(false);
  // Ravi sends a fresh presence heartbeat -> online; Zoya has an old one -> offline.
  await Presence.updateOne({ _id: ravi.id }, { $set: { at: new Date(), since: new Date(), path: "/messages" } }, { upsert: true });
  await Presence.updateOne({ _id: zoya.id }, { $set: { at: new Date(Date.now() - 10 * 60_000), since: new Date(Date.now() - 15 * 60_000), path: "/dashboard" } }, { upsert: true });
  await as(asha, () => follow({ id: zoya.id, on: true }));
  expect((await chatRows(asha))[0]!.online).toBe(true);
  expect((await chatWith(asha, ravi.id))!.online).toBe(true);
  const followed = await followingContacts(asha);
  expect(followed.find((f) => f.person.id === ravi.id)?.online).toBe(true);
  expect(followed.find((f) => f.person.id === zoya.id)?.online).toBe(false);
  // Blocking hides online status.
  await as(asha, () => act.setBlock({ id: ravi.id, on: true }));
  expect((await chatWith(asha, ravi.id))!.online).toBe(false);
});
test("management finds anyone by class and writes to them without a follow or a limit", async () => {
  const [pooja, plus, omkar] = await Promise.all([make("management", "Pooja"), make("management_plus", "Pia"), make("teacher", "Omkar Desai")]), oid = (u: ReadyUser) => new Types.ObjectId(u.id);
  const put = async (name: string, more: object) => String((await Batch.collection.insertOne({ name, code: name, archivedAt: null, ...more } as never)).insertedId);
  const [java, closed] = await Promise.all([put("Java", { teacherId: oid(teacher), students: [oid(zoya), oid(asha)] }), put("Closed", { teacherId: oid(omkar), students: [oid(ravi)], archivedAt: new Date() }), put("SQL", { teacherId: oid(omkar), students: [] })]);
  // Every open class of every teacher, and in it the teacher first.
  const list = (await chatClasses(pooja))!; expect(list).toEqual(expect.arrayContaining([{ id: java, name: "Java", teacher: "Meera Shah" }, expect.objectContaining({ name: "SQL", teacher: "Omkar Desai" })])); expect(list.some((c) => c.id === closed)).toBe(false);
  expect((await classPeople(pooja, java))!.map((p) => p.name)).toEqual(["Meera Shah", "Asha Rao", "Zoya Khan"]); expect(JSON.stringify(await classPeople(pooja, java))).not.toContain("@");
  for (const boss of [pooja, plus]) for (const to of [asha, zoya, teacher, omkar]) for (let i = 0; i < 4; i++) expect(await write(boss, to, `Note ${i}`)).toMatchObject({ ok: true });
  expect((await write(zoya, pooja, "Yes, thank you")).ok).toBe(true); expect(await chatRows(pooja)).toEqual(expect.arrayContaining([expect.objectContaining({ last: "Yes, thank you", unread: 1 })]));
  // Who is in a class stays with the office, and a closed or made-up class says nothing.
  for (const u of [teacher, asha]) { expect(await chatClasses(u)).toBeNull(); expect(await classPeople(u, java)).toBeNull(); expect((await as(u, () => act.peopleInClass({ id: java }))).ok).toBe(false); }
  expect(await as(pooja, () => act.peopleInClass({ id: java }))).toMatchObject({ ok: true }); for (const id of [closed, String(new Types.ObjectId())]) expect((await as(pooja, () => act.peopleInClass({ id }))).ok).toBe(false);
  // Somebody who blocked them isn't offered.
  await as(zoya, () => act.setBlock({ id: pooja.id, on: true })); expect((await classPeople(pooja, java))!.map((p) => p.name)).toEqual(["Meera Shah", "Asha Rao"]);
});
