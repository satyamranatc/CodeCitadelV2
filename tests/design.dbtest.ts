import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { worthOf, type Part } from "@/lib/design/compare";
import { taskOf } from "@/lib/design/tasks";
import { Batch, Design, ProjectBuild, ProjectIdea, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { checkDesign, saveDesign } from "@/server/actions/design";
import { deleteIdea, dropBuild, finishBuild, saveIdea, startBuild, tickStep } from "@/server/actions/projects";
import { designBoard, designFor, designProgress } from "@/server/design";
import { buildersOf, ideaFor, ideas } from "@/server/projects";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", () => ({ groqConfigured: () => false, reviewDesign: async () => ({ good: [], fix: null, next: "" }), draftIdea: async () => ({}) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
let asha: ReadyUser, ravi: ReadyUser, teacher: ReadyUser, other: ReadyUser, admin: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { [asha, ravi, teacher, other, admin] = await Promise.all([make("student"), make("student"), make("teacher"), make("teacher"), make("admin")]); await Batch.collection.insertOne({ name: "A", code: String(new Types.ObjectId()), teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(asha.id)] } as never); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const buttons = taskOf("buttons")!, parts = (share: number) => Object.entries(worthOf("components")).map(([part, of]) => ({ part: part as Part, got: of * share }));
test("a design keeps the best points, and solving it twice counts once", async () => {
  const send = (share: number) => as(asha, () => checkDesign({ task: "buttons", html: buttons.html, css: buttons.css, parts: parts(share), found: [] }));
  const half = await send(0.5), solved = await send(0.9), worse = await send(0.3);
  expect(half).toMatchObject({ ok: true, data: { points: 5, solved: false, isNew: false } });
  expect(solved).toMatchObject({ ok: true, data: { points: 9, solved: true, isNew: true } });
  expect(worse).toMatchObject({ ok: true, data: { best: 9, isNew: false } });
  expect((await designFor(asha.id, "buttons"))!.solvedAt).toBeTruthy();
  expect(await designProgress(asha.id)).toMatchObject({ solved: 1, perfect: 0 });
});
test("made-up points and designs are refused or cut to what a part is worth", async () => {
  const r = await as(asha, () => checkDesign({ task: "buttons", html: "x", css: "x", parts: parts(50), found: [] }));
  expect(r).toMatchObject({ ok: true, data: { solved: false } });
  expect((await as(asha, () => checkDesign({ task: "no-such-design", html: "x", css: "", parts: parts(1), found: [] }))).ok).toBe(false);
  expect((await as(asha, () => saveDesign({ task: "no-such-design", html: "x", css: "" }))).ok).toBe(false);
});
test("a teacher sees only their own students' designs", async () => {
  for (const s of [asha, ravi]) await as(s, () => checkDesign({ task: "tags", html: "<p>x</p>", css: "", parts: parts(0.4), found: [] }));
  expect((await designBoard(teacher, "tags")).list.map((p) => p.id)).toEqual([asha.id]);
  expect((await designBoard(other, "tags", asha.id)).one).toBeFalsy();
  expect(await Design.countDocuments({ task: "tags" })).toBe(2);
});

const idea = (extra: object = {}) => ({ subject: "Python", title: "Quiz game", summary: "Asks five questions.", level: 1, days: 2, steps: ["Ask", "Score", "Save"], skills: ["Lists", ""], links: [], published: true, ...extra });
const add = async (u: ReadyUser, extra: object = {}) => { const r = await as(u, () => saveIdea(idea(extra))); if (!r.ok) throw new Error(r.message); return r.data!.id!; };
test("students see published ideas only, and only the admin makes or changes one", async () => {
  const id = await add(admin, { published: false });
  expect(await ideaFor(asha, id)).toBeNull(); expect(await ideaFor(teacher, id)).toBeNull(); expect(await ideaFor(admin, id)).toMatchObject({ canEdit: true });
  expect((await as(asha, () => startBuild({ id }))).ok).toBe(false); expect((await as(asha, () => saveIdea(idea()))).ok).toBe(false);
  expect((await as(teacher, () => saveIdea(idea({ id })))).ok).toBe(false); expect((await as(teacher, () => deleteIdea({ id }))).ok).toBe(false);
  expect((await as(admin, () => saveIdea(idea({ id })))).ok).toBe(true);
  expect((await ideas(asha)).find((i) => i.id === id)).toMatchObject({ title: "Quiz game", skills: ["Lists"], mine: null });
  expect((await ProjectIdea.findById(id).lean())!.author.toString()).toBe(admin.id);
  expect((await as(teacher, () => saveIdea(idea()))).ok).toBe(false); expect(await ideaFor(teacher, id)).toMatchObject({ canEdit: false });
  expect((await as(admin, () => saveIdea(idea({ steps: [""] })))).ok).toBe(false);
  expect((await as(admin, () => saveIdea(idea({ links: [{ label: "x", url: "javascript:alert(1)" }] })))).ok).toBe(false);
});
test("subjects that differ only in capitals are one subject", async () => {
  await add(admin, { subject: "Web Design" });
  expect((await ideaFor(admin, await add(admin, { subject: "web design" })))!.subject).toBe("Web Design");
});
test("ticks stay with their step when the admin changes the list", async () => {
  const id = await add(admin);
  expect((await as(asha, () => tickStep({ id, step: 0, on: true }))).ok).toBe(false);
  await as(asha, () => startBuild({ id })); await as(asha, () => startBuild({ id }));
  for (const step of [0, 2]) await as(asha, () => tickStep({ id, step, on: true }));
  expect((await as(asha, () => tickStep({ id, step: 3, on: true }))).ok).toBe(false);
  await as(admin, () => saveIdea(idea({ id, steps: ["Plan", "Ask", "Score", "Save"] })));
  expect((await ideaFor(asha, id))!.mine!.done.toSorted()).toEqual([1, 3]);
  await as(admin, () => saveIdea(idea({ id, steps: ["Ask politely", "Score"] })));
  expect((await ideaFor(asha, id))!.mine!.done).toEqual([]);
});
test("teachers see their own students building, and deleting takes the progress too", async () => {
  const id = await add(admin);
  for (const s of [asha, ravi]) await as(s, () => startBuild({ id }));
  expect((await as(asha, () => finishBuild({ id, link: "javascript:alert(1)", finished: true }))).ok).toBe(false);
  await as(asha, () => finishBuild({ id, link: "https://github.com/asha/quiz", finished: true }));
  expect((await buildersOf(teacher, id)).map((b) => [b.id, b.finished])).toEqual([[asha.id, true]]);
  expect(await buildersOf(admin, id)).toHaveLength(2); expect(await buildersOf(other, id)).toEqual([]);
  await as(ravi, () => dropBuild({ id })); expect((await ideaFor(asha, id))!.builders).toBe(1);
  await as(admin, () => deleteIdea({ id })); expect(await ProjectBuild.countDocuments({ idea: id })).toBe(0);
});
