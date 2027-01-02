import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { GET as download } from "@/app/api/management/reports/route";
import { addDays, weekdayOf } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Chat, ChatMessage, Classwork, Course, CourseProgress, Deed, Exam, ExamNote, Fault, LabDay, LiveSession, ProjectSection, ReadDay, Register, Solve, Submission, User, Watch } from "@/lib/models";
import { DEFAULT_PROJECT_SECTIONS } from "@/lib/project-sections";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { deleteExam } from "@/server/actions/exams";
import { sendExamFeedback } from "@/server/actions/management-ops";
import { registerId } from "@/server/attendance";
import { examNotes } from "@/server/exam-notes";
import { buildManagementReport, getManagementClassrooms, getManagementStudentProfile, getManagementStudents, getManagementTeachers } from "@/server/management-ops";
import { projectSections } from "@/server/projects";
import { classCodes } from "@/server/share";

let me: ReadyUser; const pushed: { href: string }[] = [];
vi.mock("next/server", async (real) => ({ ...(await real<object>()), after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {} }));
vi.mock("@/server/push", () => ({ push: (_: unknown, what: { href: string }) => void pushed.push(what) }));
vi.mock("@/lib/cached", () => ({ cached: (_: string, __: number, load: () => unknown) => load() }));
vi.mock("@/lib/session", async (real) => {
  const { can } = await import("@/lib/rbac"), there = await real<typeof import("@/lib/session")>();
  const roles = async (...allowed: Role[]) => { if (allowed.length && !allowed.includes(me.role)) throw new there.ForbiddenError("Not allowed"); return me; };
  return { ...there, requireUser: roles, requirePermission: async (...perms: never[]) => { if (!perms.some((p) => can(me as never, p))) throw new there.ForbiddenError("Not allowed"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => { await mongoose.connection.dropDatabase(); pushed.length = 0; });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as unknown as ReadyUser; };
const DAY = 86_400_000, oid = (u: ReadyUser) => new Types.ObjectId(u.id), ago = (d: number) => new Date(Date.now() - d * DAY);
const put = async (m: { collection: { insertOne: (d: never) => Promise<unknown> } }, doc: object) => { const _id = (doc as { _id?: unknown })._id ?? new Types.ObjectId(); await m.collection.insertOne({ _id, ...doc } as never); return _id as Types.ObjectId; };

test("a student's own page shows the same numbers as the list, also with two classes, drafts, practice and rows of other students", async () => {
  const [boss, kavita, asha, ravi] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("student", "Asha"), make("student", "Ravi")]), today = dayKey(new Date());
  // The timetable is always on the weekday of five days ago, when Asha was online in Web, so the numbers are the same whatever day this runs.
  const klass = (name: string, students: ReadyUser[], more: object = {}) => put(Batch, { name, code: name, teacherId: oid(kavita), students: students.map(oid), archivedAt: null, createdAt: ago(200), slots: [{ day: weekdayOf(addDays(today, -5)), start: "10:00", end: "11:00" }], lectures: [{ title: "One" }], studentProgress: [{ studentId: oid(ravi), completedLectures: ["x", "y"], completedSteps: [] }, { studentId: oid(asha), completedLectures: ["x"], completedSteps: [] }], ...more });
  const [py, web, his, old] = await Promise.all([klass("Py", [asha, ravi]), klass("Web", [asha]), klass("His", [ravi]), klass("Old", [asha], { archivedAt: new Date() })]);
  const held = (c: Types.ObjectId, back: number, marks: [ReadyUser, string][]) => put(Register, { _id: registerId(String(c), addDays(today, -back)), held: true, marks: marks.map(([w, mark]) => ({ student: oid(w), mark })) } as object);
  await Promise.all([held(py, 1, [[asha, "offline"], [ravi, "absent"]]), held(py, 9, [[ravi, "offline"]]), held(web, 3, [[asha, "absent"]]), held(web, 5, [[asha, "online"]]), held(py, 120, [[asha, "absent"]]), held(his, 1, [[ravi, "offline"]]), held(old, 1, [[asha, "absent"]])]);
  await put(LiveSession, { batch: py, teacher: oid(kavita), title: "Live", status: "ended", startedAt: ago(1), endedAt: new Date(+ago(1) + 45 * 60_000), attendance: [] });
  const exam = (more: object = {}) => put(Exam, { title: "Test", subject: "Python", teacherId: oid(kavita), status: "published", startDate: ago(20), duration: 30, batches: [py], ...more });
  const [one, two, draft, self] = await Promise.all([exam(), exam(), exam({ status: "draft" }), exam({ selfPractice: true, title: "Alone" })]);
  const paper = (examId: Types.ObjectId, who: ReadyUser, percentage: number, back: number, answers: object[] = []) => put(Attempt, { examId, studentId: oid(who), percentage, score: percentage / 10, totalMarks: 10, status: "submitted", submittedAt: ago(back), answers });
  await Promise.all([paper(one, asha, 40, 10), paper(two, asha, 80, 130), paper(two, ravi, 100, 5), paper(draft, asha, 1, 4), paper(self, asha, 2, 3), paper(one, asha, 0, 2, [{ needsReview: true }])]);
  const work = (batch: Types.ObjectId, more: object = {}) => put(Classwork, { batch, title: "Homework", type: "assignment", status: "published", points: 10, createdAt: ago(8), ...more }), [w1, w2, , away] = await Promise.all([work(py), work(web), work(web, { status: "draft" }), work(old)]);
  const hand = (classwork: Types.ObjectId, batch: Types.ObjectId, who: ReadyUser, more: object = {}) => put(Submission, { classwork, batch, student: oid(who), status: "returned", grade: 7, feedback: "Good", turnedInAt: ago(6), returnedAt: ago(5), ...more });
  await Promise.all([hand(w1, py, asha), hand(w1, py, ravi, { grade: 1 }), hand(w2, web, asha, { status: "draft", grade: null, feedback: "" }), hand(away, old, asha)]);
  const day = (u: ReadyUser, back: number) => `${u.id}:${addDays(today, -back)}`;
  await Promise.all([put(LabDay, { _id: day(asha, 0), seconds: 1200, runs: 3, lines: 9, langs: { python: 1200 } } as object), put(LabDay, { _id: day(asha, 89), seconds: 600 } as object), put(LabDay, { _id: day(asha, 90), seconds: 6000 } as object), put(LabDay, { _id: day(asha, 180), seconds: 60_000 } as object), put(LabDay, { _id: day(ravi, 0), seconds: 9000 } as object), put(ReadDay, { _id: day(asha, 2), seconds: 900 } as object), put(ReadDay, { _id: day(ravi, 2), seconds: 90 } as object), put(Watch, { _id: "w", user: oid(asha), length: 600, percent: 50, at: ago(2) } as object), put(Solve, { _id: "s", user: oid(asha), problem: "p", solvedAt: ago(1), at: ago(1) } as object)]);
  const course = await put(Course, { title: "Python", topic: "Python", published: true, lessons: [{ title: "a" }, { title: "b" }, { title: "c" }, { title: "d" }] }); await put(CourseProgress, { _id: "c", course, user: oid(asha), done: ["a"], at: ago(1) } as object);

  const list = await getManagementStudents(boss, 90);
  for (const who of [asha, ravi]) expect((await getManagementStudentProfile(boss, who.id))!.summary).toEqual(list.students.find((s) => s.id === who.id));
  const p = (await getManagementStudentProfile(boss, asha.id))!;
  // 45 minutes in class are from the live class in Py, which counts before the timetable, and 60 from the timetable of Web.
  expect(p.summary).toMatchObject({ attendanceHeld: 3, attendanceAttended: 2, examAverage: 40, examCount: 1, examDelta: -40, assignmentCompleted: 1, assignmentTotal: 2, codingMinutes: 30, readingMinutes: 15, lectureMinutes: 5, classroomMinutes: 105, coursePercent: 25, problemsSolved: 1 });
  // The newest day first, whichever class it was in. Practice alone and work from a class they left are listed, though they don't count above.
  expect(p.attendanceHistory.map((a) => [a.batchName, a.day])).toEqual([["Py", 1], ["Web", 3], ["Web", 5], ["Py", 120]].map(([n, d]) => [n, addDays(today, -Number(d))]));
  expect(p.exams.map((e) => e.title)).toEqual(["Alone", "Test", "Test", "Test"]); expect(p.assignments).toHaveLength(3); expect(p.coding).toMatchObject({ activeDays30: 1, runs30: 3 });
  expect(p.roadmapProgress.map((r) => [r.batchName, r.lecturesCompleted, r.lecturesTotal])).toEqual([["Py", 1, 1], ["Web", 1, 1]]); expect(p.courseProgress).toMatchObject([{ done: 1, total: 4, percent: 25 }]);
  const alone = await make("student", "New"); expect(await getManagementStudentProfile(boss, alone.id)).toMatchObject({ summary: null, batches: [], exams: [], basic: { name: "New" } });
  expect(await getManagementStudentProfile(boss, String(new Types.ObjectId()))).toBeNull(); await expect(getManagementStudentProfile(asha, ravi.id)).rejects.toThrow();
});

test("what management wrote about an exam stays with the exam after the chat is gone, and only who got it can read it", async () => {
  const [boss, kavita, asha, ravi, zoya] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("student", "Asha"), make("student", "Ravi"), make("student", "Zoya")]);
  const py = await put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [asha, ravi].map(oid), archivedAt: null });
  const exam = String(await put(Exam, { title: "Test", subject: "Python", teacherId: oid(kavita), status: "expired", examType: "classroom", startDate: ago(2), endDate: ago(1), duration: 30, batches: [py], totalMarks: 10, passingMarks: 4 }));
  await put(Attempt, { examId: new Types.ObjectId(exam), studentId: oid(asha), score: 8, totalMarks: 10, percentage: 80, status: "submitted", submittedAt: ago(1), answers: [] });
  const send = (audience: string, message: string) => sendExamFeedback({ examId: exam, audience, message });
  for (const who of [asha, kavita]) { me = who; expect((await send("all", "Not from management")).ok).toBe(false); } expect(await ExamNote.countDocuments()).toBe(0);
  me = boss; expect(await send("passed", "Well done, keep going")).toMatchObject({ ok: true, data: { sent: 1 } }); expect(await send("not_taken", "You missed this exam")).toMatchObject({ ok: true });
  expect(pushed.map((p) => p.href)).toEqual([`/exams/${exam}`, `/exams/${exam}`]); expect(await ChatMessage.countDocuments()).toBe(2);
  // Six hours later.
  await Promise.all([ChatMessage.deleteMany({}), Chat.deleteMany({})]);
  expect((await examNotes(exam, asha.id)).map((n) => [n.from, n.text])).toEqual([["Pooja", "Well done, keep going"]]); expect((await examNotes(exam, ravi.id)).map((n) => n.text)).toEqual(["You missed this exam"]);
  expect(await examNotes(exam, zoya.id)).toEqual([]); expect(JSON.stringify(await examNotes(exam, asha.id))).not.toContain(asha.id);
  me = kavita; expect((await deleteExam({ id: exam })).ok).toBe(true); expect(await ExamNote.countDocuments()).toBe(0);
});

test("a download is written down, can't be repeated without end, and a failure is seen by The Architect", async () => {
  const [boss, kavita, asha] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("student", "Asha")]); await put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [oid(asha)], archivedAt: null });
  const get = (q = "") => download(new Request(`https://site.example/api/management/reports?kind=students&days=30${q}`));
  for (const who of [asha, kavita]) { me = who; expect((await get()).status).toBe(403); } expect(await Deed.countDocuments()).toBe(0);
  me = boss; const file = await get("&format=excel"); expect(file.status).toBe(200); expect(await file.text()).toContain("Asha");
  expect((await Deed.findOne().lean())).toMatchObject({ name: "Pooja", did: "Downloaded the report “Students”, last 30 days (Excel, 1 row)" });
  const spy = vi.spyOn(User, "find").mockImplementationOnce(() => { throw new Error("database is away"); }), quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  expect((await get()).status).toBe(500); expect(await Fault.findOne({ place: "management-report" }).lean()).toMatchObject({ message: "Error: database is away" }); spy.mockRestore(); quiet.mockRestore();
  let last = file; for (let i = 0; i < 40 && last.status === 200; i++) last = await get(); expect(last.status).toBe(429); expect(Number(last.headers.get("retry-after"))).toBeGreaterThan(0);
});

test("the cards on Projects never tell who made them", async () => {
  await ProjectSection.create({ ...DEFAULT_PROJECT_SECTIONS[0], published: true, createdByEmail: "maker@example.com" } as object);
  for (const role of ["student", "teacher", "management"] as const) { const cards = await projectSections(await make(role, role)); expect(cards.length).toBeGreaterThan(0); expect(JSON.stringify(cards)).not.toMatch(/@|mail/i); }
});

test("a teacher with only an account is told apart from one who works, also when the work is old", async () => {
  const [boss, kavita, omkar, , asha] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("teacher", "Omkar"), make("teacher", "Farah"), make("student", "Asha")]), today = dayKey(new Date());
  const klass = (name: string, by: ReadyUser) => put(Batch, { name, code: name, teacherId: oid(by), students: [oid(asha)], archivedAt: null, createdAt: ago(200), slots: [] }), started = async () => Object.fromEntries((await getManagementTeachers(boss, 30)).teachers.map((t) => [t.name, t.started]));
  const [py] = await Promise.all([klass("Py", kavita), klass("New", omkar)]);
  await put(Register, { _id: registerId(String(py), addDays(today, -1)), held: true, marks: [{ student: oid(asha), mark: "online" }] });
  expect(await started()).toMatchObject({ Kavita: true, Omkar: false, Farah: false });
  // The class carries its last day, split up. One nobody has marked says nothing instead of zeros.
  const rolls = Object.fromEntries((await getManagementClassrooms(boss, 30)).classrooms.map((c) => [c.name, c.lastRoll]));
  expect(rolls.Py).toMatchObject({ day: addDays(today, -1), students: 1, offline: 0, online: 1, absent: 0 }); expect(rolls.New).toBeNull();
  const report = await buildManagementReport(boss, "teachers", { days: 30 }), row = (name: string) => report.rows.find((r) => r[0] === name)!;
  expect(row("Omkar")).toContain("Hasn’t started yet"); expect(row("Kavita")).not.toContain("Hasn’t started yet"); for (const r of report.rows) expect(r).toHaveLength(report.headers.length);
  // An exam from long ago is still a start.
  await put(Exam, { title: "Old", subject: "Python", teacherId: oid(omkar), status: "published", startDate: ago(400), duration: 30, batches: [] });
  expect(await started()).toMatchObject({ Omkar: true, Farah: false });
});

test("the office sees the code of every open class, a teacher only their own", async () => {
  const [boss, kavita, rahul, asha] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("teacher", "Rahul"), make("student", "Asha")]);
  const klass = (name: string, by: ReadyUser, more: object = {}) => put(Batch, { name, code: `${name}CODE`, teacherId: oid(by), students: [oid(asha)], archivedAt: null, ...more });
  await Promise.all([klass("Web", kavita), klass("Java", rahul), klass("Api", kavita), klass("Old", rahul, { archivedAt: new Date() })]);
  expect((await classCodes(boss)).map((c) => [c.teacher, c.name, c.code, c.students])).toEqual([["Kavita", "Api", "ApiCODE", 1], ["Kavita", "Web", "WebCODE", 1], ["Rahul", "Java", "JavaCODE", 1]]);
  expect((await classCodes(rahul)).map((c) => c.name)).toEqual(["Java"]);
});
