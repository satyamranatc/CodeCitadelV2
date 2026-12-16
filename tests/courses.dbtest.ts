import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Course, CourseProgress, PostImage, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { addLessons, addPicture, deleteCourse, deleteLesson, keepPlace, markLesson, moveLesson, publishCourse, saveCourse, saveLesson, setLength } from "@/server/actions/courses";
import { courseFor, courses, goOn, learnersOf, lessonFor } from "@/server/courses";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/cloud-photos", () => ({ cloudPhotos: () => false, putPhoto: async () => {}, dropPhoto: async () => {} }));
vi.mock("@/lib/ai", () => ({ groqConfigured: () => false, draftNotes: async () => ({ notes: "x" }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const A = "https://youtu.be/M7lc1UVf-VE", B = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
let asha: ReadyUser, ravi: ReadyUser, teacher: ReadyUser, other: ReadyUser, admin: ReadyUser, asked: string[];
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => {
  [asha, ravi, teacher, other, admin] = await Promise.all([make("student"), make("student"), make("teacher"), make("teacher"), make("admin")]); await Course.deleteMany({});
  await Batch.collection.insertOne({ name: "A", code: String(new Types.ObjectId()), teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(asha.id)] } as never);
  asked = []; vi.stubGlobal("fetch", async (url: string) => { asked.push(url); return url.includes("dQw4w9WgXcQ") ? new Response("{}", { status: 403 }) : Response.json({ title: "What is Git?" }); });
});
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
const start = async (lines = `${A}\nBranches: ${B}`) => { const r = await as(teacher, () => saveCourse({ topic: "git", title: "Git from zero", summary: "", level: 1, learn: ["", "Save work"] })), id = r.ok ? r.data!.id : ""; const l = await as(teacher, () => addLessons({ id, section: "Start", lines })); return { id, l, ids: l.ok ? l.data!.ids : [] }; };

test("links become lessons with YouTube's names, and a private video is pointed out", async () => {
  const { id, l } = await start(), c = await courseFor(teacher, id);
  expect(c).toMatchObject({ topic: "Git", published: false, learn: ["Save work"], count: 2 }); expect(c!.sections[0]!.items.map((x) => x.title)).toEqual(["What is Git?", "Branches"]);
  expect(l).toMatchObject({ ok: true }); expect(l.ok && l.message).toContain("Unlisted, not Private"); expect(asked.every((u) => u.startsWith("https://www.youtube.com/oembed?"))).toBe(true);
  expect(await as(teacher, () => addLessons({ id, section: "", lines: "https://vimeo.com/1234" }))).toMatchObject({ ok: false });
});
test("a draft is only its teacher's, and publishing opens it to every student", async () => {
  const { id, ids } = await start();
  expect(await courseFor(asha, id)).toBeNull(); expect(await courseFor(other, id)).toBeNull(); expect(await lessonFor(ravi, id, ids[0]!)).toBeNull(); expect(await courseFor(admin, id)).not.toBeNull();
  expect(await as(asha, () => keepPlace({ id, lesson: ids[0], place: 5 }))).toMatchObject({ ok: false });
  for (const u of [other, asha]) expect(await as(u, () => publishCourse({ id, on: true }))).toMatchObject({ ok: false });
  expect(await as(teacher, () => publishCourse({ id, on: true }))).toMatchObject({ ok: true });
  for (const u of [asha, ravi, other]) expect((await courseFor(u, id))!.canEdit).toBe(false);
  const empty = await as(teacher, () => saveCourse({ topic: "COA", title: "Empty", level: 1 })); expect(await as(teacher, () => publishCourse({ id: empty.ok ? empty.data!.id : "", on: true }))).toMatchObject({ ok: false });
});
test("a student goes on where they stopped, and finishes the course", async () => {
  const { id, ids } = await start(); await as(teacher, () => publishCourse({ id, on: true }));
  await as(asha, () => keepPlace({ id, lesson: ids[0], place: 83.7 })); expect(await lessonFor(asha, id, ids[0]!)).toMatchObject({ start: 83, n: 1, after: { id: ids[1] } }); expect((await lessonFor(asha, id, ids[1]!))!.start).toBe(0);
  expect(await as(asha, () => markLesson({ id, lesson: ids[0], on: true }))).toMatchObject({ ok: true, data: { percent: 50 } }); await as(asha, () => markLesson({ id, lesson: ids[0], on: true }));
  expect(goOn(await courses(asha))).toMatchObject({ id, mine: { done: 1, percent: 50, next: ids[1], title: "Branches" } });
  expect(await as(asha, () => markLesson({ id, lesson: ids[1], on: true }))).toMatchObject({ data: { percent: 100 } }); expect((await CourseProgress.findById(`${id}:${asha.id}`).lean())!.doneAt).toBeTruthy();
  expect(await as(asha, () => markLesson({ id, lesson: ids[1], on: false }))).toMatchObject({ data: { percent: 50 } });
  expect(await as(asha, () => markLesson({ id, lesson: "nothere1", on: true }))).toMatchObject({ ok: false }); expect(await as(teacher, () => markLesson({ id, lesson: ids[0], on: true }))).toMatchObject({ ok: false });
});
test("a teacher sees their own students, the admin sees everyone", async () => {
  const { id, ids } = await start(); await as(teacher, () => publishCourse({ id, on: true })); for (const u of [asha, ravi]) await as(u, () => markLesson({ id, lesson: ids[0], on: true }));
  expect((await learnersOf(teacher, id)).map((p) => p.id)).toEqual([asha.id]); expect((await learnersOf(admin, id)).map((p) => p.id).sort()).toEqual([asha.id, ravi.id].sort()); expect(await learnersOf(other, id)).toEqual([]);
  expect((await courseFor(ravi, id))!.students).toBe(2);
});
test("lessons can be changed, moved and deleted, only by their teacher", async () => {
  const { id, ids } = await start(), edit = (lesson: string, d: object) => saveLesson({ id, lesson, title: "T", section: "Start", video: A, notes: "", links: [], ...d });
  expect(await as(other, () => edit(ids[0]!, {}))).toMatchObject({ ok: false }); expect(await as(teacher, () => edit(ids[0]!, { video: "https://example.com" }))).toMatchObject({ ok: false });
  await as(teacher, () => setLength({ id, lesson: ids[0], seconds: 90.4 })); await as(teacher, () => setLength({ id, lesson: ids[0], seconds: 5 })); expect((await courseFor(teacher, id))!.seconds).toBe(90);
  await as(teacher, () => edit(ids[0]!, { notes: "## Hi", section: "End" })); expect((await courseFor(teacher, id))!.sections.map((s) => s.name)).toEqual(["End", "Start"]); expect((await lessonFor(teacher, id, ids[0]!))!.lesson).toMatchObject({ notes: "## Hi", seconds: 90 });
  await as(teacher, () => edit(ids[0]!, { video: B })); expect((await courseFor(teacher, id))!.seconds).toBe(0);
  await as(teacher, () => moveLesson({ id, lesson: ids[1], by: -1 })); expect((await courseFor(teacher, id))!.sections).toHaveLength(1);
  await as(teacher, () => deleteLesson({ id, lesson: ids[1] })); expect((await courseFor(teacher, id))!.count).toBe(1);
  await as(teacher, () => publishCourse({ id, on: true })); expect(await as(teacher, () => deleteLesson({ id, lesson: ids[0] }))).toMatchObject({ ok: false });
});
test("pictures go when nothing shows them any more, and a deleted course leaves nothing behind", async () => {
  const { id, ids } = await start(), jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64");
  expect(await as(other, () => addPicture({ id, data: jpg }))).toMatchObject({ ok: false }); expect(await as(teacher, () => addPicture({ id, data: Buffer.alloc(300).toString("base64") }))).toMatchObject({ ok: false });
  const put = async () => { const r = await as(teacher, () => addPicture({ id, data: jpg })); return r.ok ? r.data!.id : ""; }, one = await put(), two = await put(), save = (notes: string) => as(teacher, () => saveLesson({ id, lesson: ids[0], title: "T", section: "", video: A, notes, links: [] }));
  await save(`![a](picture:${one})\n![b](picture:${two})`); await save(`![b](picture:${two})`); expect(await PostImage.exists({ _id: one })).toBeNull(); expect(await PostImage.exists({ _id: two })).toBeTruthy();
  await as(teacher, () => publishCourse({ id, on: true })); await as(asha, () => markLesson({ id, lesson: ids[0], on: true }));
  expect(await as(other, () => deleteCourse({ id }))).toMatchObject({ ok: false }); expect(await as(teacher, () => deleteCourse({ id }))).toMatchObject({ ok: true });
  expect(await PostImage.exists({ _id: two })).toBeNull(); expect(await CourseProgress.countDocuments({ course: id })).toBe(0);
});
