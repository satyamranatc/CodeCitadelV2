import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { testsKey } from "@/lib/checks";
import { Batch, Classwork, DataLab, Design, Solve, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { ClassworkDoc, Role } from "@/lib/types";
import { joinClass, keepNotebook, returnWork, saveClasswork, saveWork, unsubmitWork } from "@/server/actions/classes";
import { judgeDataWork } from "@/server/actions/data-lab";
import { markBySolved, practiceCatalogue } from "@/server/actions/homework";
import { judge } from "@/server/actions/logic";
import { answersOf, catalogue, doneIn, homeworkStrip, isHomework, progressOf, tidy } from "@/server/homework";
import { LOGIC_TOTAL, openProblem, problemOf } from "@/server/logic";
import { openDataTask } from "@/server/data-lab";

let me: ReadyUser, locked = false;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/unlock", async (real) => ({ ...(await real<typeof import("@/lib/unlock")>()), unlockFrom: () => ({ open: !locked, done: 0, next: 0, paused: false }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, getUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role!)) throw new AuthError("No"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const idOf = (d: unknown) => String((d as { _id: Types.ObjectId })._id);
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const tabs = catalogue(), keysOf = (tab: number, level: number) => tabs[tab]!.levels[level]!.items.map((i) => i.key), idIn = (key: string) => key.slice(key.indexOf(":") + 1);
const first = keysOf(0, 0)[0]!, deep = keysOf(0, 5)[0]!, sql = keysOf(4, 3)[0]!, HOUR = 3_600_000;
const local = (at: number) => new Date(at + 5.5 * HOUR).toISOString().slice(0, 16);
const solveLogic = (key: string, right = true) => { const p = problemOf(idIn(key))!; return judge({ id: p.id, lang: "python", code: "print(1)", key: testsKey(p.tests), results: p.tests.map((t) => ({ out: right ? t.output : "wrong!", err: "", ended: "ok" })) }); };
const solvedAt = (user: string, key: string, at: number) => Solve.updateOne({ _id: `${user}:${idIn(key)}:c` }, { $set: { user, problem: idIn(key), lang: "c", code: "", tries: 2, best: 1, total: 1, solvedAt: new Date(at), at: new Date(at) } }, { upsert: true });
async function room(students: ReadyUser[]) {
  const teacher = await make("teacher"), code = String(new Types.ObjectId()).slice(-6).toUpperCase(), id = idOf(await Batch.create({ name: "A", code, teacherId: teacher.id, students: students.map((s) => s.id) } as object));
  const give = async (practice: string[], more: object = {}) => { me = teacher; const r = await saveClasswork({ id, type: "assignment", title: "Week 1", points: 30, status: "published", allowLate: true, dueAt: "", practice, ...more }); if (!r.ok) throw new Error(r.message); return r.data!.id!; };
  return { teacher, id, code, give, work: async (w: string) => (await Classwork.findById(w).lean<ClassworkDoc>())!, sub: (w: string, s: ReadyUser) => Submission.findOne({ classwork: w, student: s.id }).lean() };
}

test("the picker lists every kind of practice, and gives no answer away", async () => {
  me = await make("student"); expect(await practiceCatalogue()).toMatchObject({ ok: false });
  expect(tabs.map((t) => t.name)).toEqual(["Programs", "Web design", "JavaScript", "React", "SQL", "Python for data"]);
  expect(tabs[0]!.levels.flatMap((l) => l.items)).toHaveLength(LOGIC_TOTAL);
  expect(tabs[2]!.levels[0]!.items[0]).toMatchObject({ key: "data:js-hello", href: "/javascript/js-hello" }); expect(tabs[3]!.levels[0]!.items[0]).toMatchObject({ key: "data:react-hello", href: "/react/react-hello" });
  expect(Object.keys(tabs[0]!.levels[0]!.items[0]!).sort()).toEqual(["ask", "href", "key", "title"]);
  expect(tidy([sql, "logic:nope", first, first])).toEqual([first, sql]);
});

test("homework opens what is locked, hands itself in, and shows its way back", async () => {
  const asha = await make("student"), ravi = await make("student"), c = await room([asha]);
  me = c.teacher; expect(await saveClasswork({ id: c.id, type: "assignment", title: "x", status: "published", points: 5, practice: ["logic:nope"] })).toMatchObject({ ok: false });
  expect(await openDataTask(asha, "sql", idIn(sql))).toBe("closed");
  const w = await c.give([sql, deep, first]); expect((await c.work(w)).practice).toEqual([first, deep, sql]);
  expect(await isHomework(asha, deep)).toBe(true); expect(await isHomework(ravi, deep)).toBe(false);
  expect(await openProblem(asha, idIn(deep))).toMatchObject({ id: idIn(deep) }); expect(await openDataTask(asha, "sql", idIn(sql), true)).toMatchObject({ room: { kind: "sql" } });

  locked = true;
  me = ravi; expect(await solveLogic(deep)).toMatchObject({ ok: false });
  me = asha; expect(await solveLogic(keysOf(0, 0)[1]!)).toMatchObject({ ok: false });
  expect(await saveWork({ id: c.id, classworkId: w, text: "done", links: [], turnIn: true })).toMatchObject({ ok: false });
  expect(await solveLogic(first, false)).toMatchObject({ ok: true }); expect(await solveLogic(deep)).toMatchObject({ ok: true });
  expect(await homeworkStrip(asha, deep)).toMatchObject({ done: 1, total: 3, next: { title: expect.any(String) } });
  expect((await progressOf(await c.work(w), [asha.id])).of(asha.id).cells.map((x) => x.state)).toEqual(["tried", "done", "none"]);
  expect(await c.sub(w, asha)).toBeNull();
  await solveLogic(first); expect(await judgeDataWork({ id: idIn(sql), code: "SELECT 1 FROM students", checks: Array(12).fill(true) })).toMatchObject({ ok: true, data: { solved: true } });
  // Its SQL ran in the student's own browser, so a teacher looks before there are marks.
  expect(await c.sub(w, asha)).toMatchObject({ status: "turned_in", grade: null, auto: true, late: false });
  locked = false;
  expect((await answersOf(await c.work(w), asha.id)).get(deep)).toBe("print(1)");

  // A question added later makes it unfinished again, and taking it out finishes it again.
  const more = keysOf(1, 0)[0]!, edit = { classworkId: w }; await c.give([first, deep, sql, more], edit); expect(await c.sub(w, asha)).toMatchObject({ status: "draft", grade: null });
  await c.give([first, deep, sql], { ...edit, points: 10 }); expect(await c.sub(w, asha)).toMatchObject({ status: "turned_in", grade: null });
  // The phone app leaves the questions out, which keeps them.
  me = c.teacher; await saveClasswork({ id: c.id, classworkId: w, type: "assignment", title: "Renamed", points: 10, status: "published", dueAt: "" }); expect((await c.work(w)).practice).toHaveLength(3);
  // Marks from a teacher stay, whatever happens to the homework.
  await returnWork({ id: c.id, classworkId: w, studentId: asha.id, grade: 4, feedback: "Copied" }); await c.give([first, deep, sql, more], edit); expect(await c.sub(w, asha)).toMatchObject({ grade: 4, status: "returned" });
});

test("the due date decides what counts", async () => {
  const [early, late, part, none] = await Promise.all([make("student"), make("student"), make("student"), make("student")]), c = await room([early, late, part, none]), due = Math.floor((Date.now() - HOUR) / 60_000) * 60_000, keys = keysOf(0, 0).slice(0, 2);
  await Promise.all([...keys.flatMap((k) => [solvedAt(early.id, k, due - HOUR), solvedAt(late.id, k, due + 60_000)]), solvedAt(part.id, keys[0]!, due - HOUR)]);
  const w = await c.give(keys, { dueAt: local(due) });
  expect(await c.sub(w, early)).toMatchObject({ grade: 30, late: false }); expect(await c.sub(w, late)).toMatchObject({ grade: 30, late: true }); expect(await c.sub(w, part)).toBeNull();
  const strict = await c.give(keys, { dueAt: local(due), allowLate: false }); expect(await c.sub(strict, late)).toBeNull();
  expect((await progressOf(await c.work(strict), [late.id])).of(late.id)).toMatchObject({ done: 0, cells: [{ state: "closed" }, { state: "closed" }] });
  expect((await doneIn([await c.work(w)], part.id)).get(w)).toMatchObject({ done: 1, total: 2, marks: 15 });

  me = part; expect(await markBySolved({ id: c.id, classworkId: w })).toMatchObject({ ok: false });
  me = c.teacher; expect(await markBySolved({ id: c.id, classworkId: w })).toMatchObject({ ok: true, message: "2 students marked" });
  expect(await c.sub(w, part)).toMatchObject({ status: "returned", grade: 15 }); expect(await c.sub(w, none)).toMatchObject({ grade: 0 }); expect(await c.sub(w, early)).toMatchObject({ grade: 30 });
  const open = await c.give(keys, { dueAt: local(Date.now() + HOUR) }); me = c.teacher; expect(await markBySolved({ id: c.id, classworkId: open })).toMatchObject({ ok: false });

  // Someone who joins with the work already behind them is finished at once.
  const joiner = await make("student"); await Promise.all(keys.map((k) => solvedAt(joiner.id, k, due - HOUR)));
  me = joiner; expect(await joinClass({ code: c.code })).toMatchObject({ ok: true }); expect(await c.sub(open, joiner)).toMatchObject({ status: "returned", auto: true });
});

test("designs and data questions count by their own record, and drafts stay private", async () => {
  const asha = await make("student"), c = await room([asha]), design = keysOf(1, 0)[0]!, w = await c.give([design, sql], { status: "draft" });
  expect(await isHomework(asha, design)).toBe(false);
  await Design.create({ _id: `${asha.id}:${idIn(design)}`, user: asha.id, task: idIn(design), tries: 1, best: 10, solvedAt: new Date(), at: new Date() } as object);
  await DataLab.create({ _id: `${asha.id}:${idIn(sql)}`, user: asha.id, track: "sql", task: idIn(sql), tries: 3, best: 100, solvedAt: new Date(), at: new Date() } as object);
  expect(await c.sub(w, asha)).toBeNull();
  await c.give([design, sql], { classworkId: w }); expect(await c.sub(w, asha)).toMatchObject({ auto: true, status: "turned_in", grade: null });
  // A teacher who has looked gives the marks with one press.
  me = c.teacher; expect(await markBySolved({ id: c.id, classworkId: w })).toMatchObject({ ok: true, message: "1 student marked" }); expect(await c.sub(w, asha)).toMatchObject({ status: "returned", grade: 30 });
  expect(await markBySolved({ id: c.id, classworkId: w })).toMatchObject({ ok: false });
});

test("a notebook keeps itself, is handed in and taken back, and an older app can't empty it", async () => {
  const asha = await make("student"), ravi = await make("student"), c = await room([asha]), w = await c.give([], { notebook: { topics: ["Loops: for and while"], criteria: [], templateId: "", theme: "classic" } }), key = { id: c.id, classworkId: w };
  const keep = (notebookHtml: string) => keepNotebook({ ...key, notebookHtml, paper: "grid", links: [] });
  me = ravi; expect(await keep("<p>Hi</p>")).toMatchObject({ ok: false });
  me = asha; expect(await keep("<h2>Loops</h2><p>Again</p><script>x</script>")).toMatchObject({ ok: true });
  expect(await c.sub(w, asha)).toMatchObject({ status: "draft", paper: "grid", notebookHtml: "<h2>Loops</h2><p>Again</p>" });
  // An older phone app sends the words only.
  expect(await saveWork({ ...key, text: "One <b>\nTwo", links: [], turnIn: true })).toMatchObject({ ok: true });
  expect(await c.sub(w, asha)).toMatchObject({ status: "turned_in", notebookHtml: "<p>One &lt;b></p><p>Two</p>" });
  expect(await keep("<p>Late change</p>")).toMatchObject({ ok: false }); expect((await c.sub(w, asha))!.text).toContain("Two");
  expect(await unsubmitWork(key)).toMatchObject({ ok: true }); expect(await keep("<p>Better</p>")).toMatchObject({ ok: true });
  expect(await saveWork({ ...key, notebookHtml: "<p>Better</p>", links: [], turnIn: true })).toMatchObject({ ok: true });
  me = c.teacher; expect(await returnWork({ ...key, studentId: asha.id, grade: 25, feedback: "Good" })).toMatchObject({ ok: true });
  expect(await c.sub(w, asha)).toMatchObject({ status: "returned", grade: 25, notebookHtml: "<p>Better</p>" });
});
