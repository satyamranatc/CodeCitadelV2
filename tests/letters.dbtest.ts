import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Bulletin, BulletinPhoto, Letter, User } from "@/lib/models";
import { can } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { Permission } from "@/lib/rbac";
import type { LetterDoc, Role } from "@/lib/types";
import { deleteBulletin, endBulletin, readBulletin, saveBulletin } from "@/server/actions/bulletins";
import { answerLetter, deleteLetter, openLetter, saveNote, sawAnswer, sendLetter, takeBack, writeBack } from "@/server/actions/letters";
import { bulletinRows, bulletinsFor, dropUnused, keepBulletinPhoto } from "@/server/bulletins";
import { deskNumbers, inbox, lettersNews, myLetter, myLetters, officeLetter } from "@/server/letters";

let me: ReadyUser, jobs: Promise<unknown>[] = [];
const pushed: { to: string[]; title: string; body: string }[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve().then(f)) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => Promise<unknown>) => load() }));
vi.mock("@/lib/cloud-photos", () => ({ cloudPhotos: () => null, putPhoto: vi.fn(), dropPhoto: vi.fn(), photoUrl: () => null }));
vi.mock("@/server/push", () => ({ push: (to: unknown, p: { title: string; body: string }) => void jobs.push((async () => { pushed.push({ to: ((typeof to === "function" ? await to() : to) as unknown[]).map(String), title: p.title, body: p.body }); })()) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", getUser: async () => me, requireUser: who, requirePermission: async (...perms: Permission[]) => { if (!perms.some((p) => can(me, p))) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const oid = () => String(new Types.ObjectId()), HOUR = 3600_000, DAY = 24 * HOUR;
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${oid()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
let asha: ReadyUser, ravi: ReadyUser, teacher: ReadyUser, office: ReadyUser, boss: ReadyUser;
const settle = async () => { while (jobs.length) await Promise.all(jobs.splice(0)); };
const as = async <T,>(who: ReadyUser, act: () => Promise<T>) => { me = who; const r = await act(); await settle(); return r; };
const refused = async (who: ReadyUser, act: () => Promise<unknown>) => { const r = await as(who, () => act().then((x) => x, () => ({ ok: false }))); expect(r).toMatchObject({ ok: false }); };
const write = async (more: object = {}, who = asha) => { const id = oid(); expect(await as(who, () => sendLetter({ id, kind: "complaint", topic: "labs", title: "The fan is broken", text: "It has not worked since Monday.", ...more }))).toMatchObject({ ok: true }); return id; };
const row = async (id: string) => (await Letter.findById(id).lean<LetterDoc>())!;

beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); jobs = []; pushed.length = 0;
  [asha, ravi, teacher, office, boss] = await Promise.all([make("Asha Rao"), make("Ravi Jain"), make("Kavita", "teacher"), make("Pooja", "management"), make("Architect", "admin")]) as [ReadyUser, ReadyUser, ReadyUser, ReadyUser, ReadyUser];
  await Batch.create({ name: "Python", code: "PYTHON1", teacherId: teacher.id, students: [asha.id, ravi.id] } as object);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a letter goes from sent to solved, and both sides see where it stands", async () => {
  const id = await write();
  expect(await lettersNews(office)).toBe(1);
  await as(office, () => openLetter({ id }));
  expect((await row(id)).state).toBe("seen");
  await as(office, () => answerLetter({ id, text: "An electrician comes today.", to: "working" }));
  expect(await lettersNews(asha)).toBe(1);
  expect(await lettersNews(office)).toBe(0);
  expect((await myLetter(asha, id))!.steps.map((s) => s.text)).toContain("An electrician comes today.");
  await as(asha, () => sawAnswer({ id }));
  expect(await lettersNews(asha)).toBe(0);
  await as(office, () => answerLetter({ id, text: "", to: "solved" }));
  expect(await row(id)).toMatchObject({ state: "solved", news: true });
  // It wasn't solved after all.
  await as(asha, () => writeBack({ id, text: "It stopped again." }));
  expect(await row(id)).toMatchObject({ state: "seen", waits: true });
  expect((await row(id)).doneAt).toBeUndefined();
  expect(await lettersNews(office)).toBe(1);
});
test("only the office and its writer can read a letter, and the office's note stays inside", async () => {
  const id = await write();
  expect(await myLetter(ravi, id)).toBeNull();
  expect(await myLetters(ravi)).toEqual([]);
  await as(office, () => saveNote({ id, note: "Ask the electrician" }));
  expect((await officeLetter(id))!.note).toBe("Ask the electrician");
  expect(JSON.stringify([await myLetter(asha, id), await myLetters(asha)])).not.toContain("electrician");
  for (const who of [teacher, asha, ravi]) { await refused(who, () => openLetter({ id })); await refused(who, () => answerLetter({ id, text: "Hello", to: "solved" })); await refused(who, () => saveNote({ id, note: "x" })); }
  for (const who of [teacher, asha, office]) await refused(who, () => deleteLetter({ id }));
  for (const act of [writeBack, takeBack, sawAnswer]) await as(ravi, () => act({ id, text: "Mine now" }));
  expect(await row(id)).toMatchObject({ state: "sent", steps: [], news: false });
  await as(boss, () => deleteLetter({ id }));
  expect(await Letter.countDocuments()).toBe(0);
});
test("sending twice makes one, and it can be taken back only until somebody opens it", async () => {
  const id = await write(); me = asha;
  expect(await sendLetter({ id, kind: "complaint", topic: "labs", title: "Again", text: "Again and again" })).toMatchObject({ ok: true });
  expect(await Letter.countDocuments()).toBe(1);
  const other = await write();
  expect(await as(asha, () => takeBack({ id: other }))).toMatchObject({ ok: true });
  await as(office, () => openLetter({ id }));
  await refused(asha, () => takeBack({ id }));
  expect(await Letter.countDocuments()).toBe(1);
});
test("a student without a class can't write, and closing needs a reason", async () => {
  const guest = await make("Nobody");
  await refused(guest, () => sendLetter({ id: oid(), kind: "complaint", topic: "labs", title: "Hello", text: "Hello there" }));
  const id = await write();
  await refused(office, () => answerLetter({ id, text: "", to: "closed" }));
  await refused(office, () => answerLetter({ id, text: "", to: "" }));
  expect(await as(office, () => answerLetter({ id, text: "We can't move that wall.", to: "closed" }))).toMatchObject({ ok: true });
});
test("notifications never show what was written, and safety reaches the office at once", async () => {
  await write(); expect(pushed).toEqual([]);
  const id = await write({ topic: "safety", title: "Secret title", text: "Secret words" });
  expect(pushed).toHaveLength(1);
  expect(pushed[0]!.to.sort()).toEqual([office.id, boss.id].sort());
  await as(office, () => answerLetter({ id, text: "Secret answer", to: "" }));
  expect(pushed[1]!.to).toEqual([asha.id]);
  expect(JSON.stringify(pushed)).not.toMatch(/Secret/);
});
test("the inbox puts safety first, then who waits longest, and finds a letter by name", async () => {
  const old = await write(); await Letter.updateOne({ _id: old } as object, { $set: { lastAt: new Date(Date.now() - 3 * DAY) } });
  await write({ title: "Open on Sundays", kind: "suggestion", topic: "classes" }, ravi);
  const safe = await write({ topic: "safety", title: "Dark stairs" }, ravi);
  const all = await inbox({ show: "waiting", most: 30 });
  expect(all.rows.map((r) => r.id).slice(0, 2)).toEqual([safe, old]);
  expect(all.rows[1]!.by).toMatchObject({ name: "Asha Rao", classes: ["Python"] });
  expect(all.count).toEqual({ waiting: 3, open: 3, done: 0, all: 3 });
  expect((await inbox({ show: "all", q: "asha", most: 30 })).rows.map((r) => r.id)).toEqual([old]);
  expect((await inbox({ show: "all", q: ".*", most: 30 })).rows).toEqual([]);
  expect((await inbox({ show: "all", kind: "suggestion", most: 30 })).rows).toHaveLength(1);
  expect(await inbox({ show: "all", most: 2 })).toMatchObject({ more: true });
  expect(await deskNumbers(30)).toMatchObject({ waiting: 3, urgent: 1, came: 3, solved: 0, hours: null });
});

const words = { kind: "news", title: "Closed on Monday", message: "", links: [], photos: [] as string[], from: "", days: 3 as number | null, until: "", again: false };
const tell = async (who: ReadyUser, more: object = {}) => { const id = oid(), r = await as(who, () => saveBulletin({ id, fresh: true, ...words, ...more })); return { id, r }; };
test("an announcement shows for its days and then goes by itself", async () => {
  const { id, r } = await tell(teacher);
  expect(r).toMatchObject({ ok: true });
  expect((await bulletinsFor(asha)).map((b) => b.title)).toEqual(["Closed on Monday"]);
  await Bulletin.updateOne({ _id: id } as object, { $set: { until: new Date(Date.now() - 1000) } });
  expect(await bulletinsFor(asha)).toEqual([]);
  expect((await bulletinRows(teacher))[0]).toMatchObject({ phase: "over", mine: true });
});
test("one for later stays hidden until then, and important ones come first", async () => {
  const later = (ms: number) => new Date(Date.now() + ms + 5.5 * HOUR).toISOString().slice(0, 16);
  expect((await tell(office, { from: later(DAY), days: null, until: later(2 * DAY) })).r).toMatchObject({ ok: true });
  expect(await bulletinsFor(asha)).toEqual([]);
  expect((await tell(office, { title: "Fire drill", kind: "important" })).r).toMatchObject({ ok: true });
  expect((await tell(office, { title: "Newest" })).r).toMatchObject({ ok: true });
  expect((await bulletinsFor(asha)).map((b) => b.title)).toEqual(["Fire drill", "Newest"]);
  expect((await tell(office, { days: null, until: later(-DAY) })).r).toMatchObject({ ok: false });
  expect((await tell(office, { days: 500 })).r).toMatchObject({ ok: false });
});
test("students can't announce, and a teacher can't change somebody else's", async () => {
  await refused(asha, () => saveBulletin({ id: oid(), fresh: true, ...words }));
  const { id } = await tell(office), mine = await tell(teacher);
  for (const act of [endBulletin, deleteBulletin]) await refused(teacher, () => act({ id }));
  await refused(teacher, () => saveBulletin({ id, fresh: false, ...words, title: "Changed" }));
  // Saying that it is new doesn't get around that.
  await refused(teacher, () => saveBulletin({ id, fresh: true, ...words, title: "Changed" }));
  expect((await Bulletin.findById(id).lean<{ title: string }>())!.title).toBe("Closed on Monday");
  expect(await as(office, () => endBulletin({ id: mine.id }))).toMatchObject({ ok: true });
});
test("reading counts once for each student, and 'as new again' starts over", async () => {
  const { id } = await tell(teacher);
  await as(asha, () => readBulletin({ id })); await as(asha, () => readBulletin({ id }));
  expect((await bulletinsFor(asha))[0]!.read).toBe(true);
  expect((await bulletinsFor(ravi))[0]!.read).toBe(false);
  expect((await bulletinRows(teacher))[0]!.reads).toBe(1);
  await as(teacher, () => saveBulletin({ id, fresh: false, ...words, title: "Closed on Tuesday" }));
  expect((await bulletinsFor(asha))[0]!.read).toBe(true);
  await as(teacher, () => saveBulletin({ id, fresh: false, ...words, again: true }));
  expect((await bulletinsFor(asha))[0]!.read).toBe(false);
});
test("photos belong to who added them, go with their announcement, and unused ones are cleaned up", async () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]), size = { width: 10, height: 10 };
  await expect(keepBulletinPhoto(teacher.id, Buffer.from("<svg>".repeat(50)), size)).rejects.toThrow();
  const p = await keepBulletinPhoto(teacher.id, jpeg, size), loose = await keepBulletinPhoto(teacher.id, jpeg, size);
  expect((await tell(office, { photos: [p.id] })).r).toMatchObject({ ok: false });
  const { id, r } = await tell(teacher, { photos: [p.id] });
  expect(r).toMatchObject({ ok: true });
  await BulletinPhoto.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 2 * DAY) } });
  await dropUnused();
  expect(await BulletinPhoto.exists({ _id: loose.id } as object)).toBeNull();
  expect(await BulletinPhoto.exists({ _id: p.id } as object)).toBeTruthy();
  await as(teacher, () => deleteBulletin({ id }));
  expect(await BulletinPhoto.countDocuments()).toBe(0);
});
