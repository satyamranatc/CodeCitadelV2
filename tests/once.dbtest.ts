import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const { Attempt, AttemptArchive, Batch, Classwork, Exam, LabDay, Register, User } = await import("@/lib/models");
const { studentHome } = await import("@/server/dashboard"), { listClasses } = await import("@/server/classes"), { facesOf } = await import("@/server/once"), { myAttendance, myAttendanceIn } = await import("@/server/attendance");
type Ready = Parameters<typeof studentHome>[0];
const as = (u: { _id: unknown; name: string }) => ({ id: String(u._id), name: u.name, role: "student", approved: true }) as Ready;
const person = (name: string, role: string) => User.create({ name, role, email: `${name.replace(/ /g, ".")}@x.test`.toLowerCase(), auth0Id: `t|${name}`, isApproved: true } as object);
let asha: Ready, ravi: Ready, a: string, b: string, teacher: Types.ObjectId;
beforeAll(async () => {
  await mongoose.connect(uri); await mongoose.connection.dropDatabase();
  const [t, s1, s2] = await Promise.all([person("Kavita Joshi", "teacher"), person("Asha Verma", "student"), person("Ravi Kumar", "student")]);
  teacher = t._id; asha = as(s1); ravi = as(s2);
  const make = (name: string, students: unknown[], archivedAt: Date | null = null) => Batch.create({ name, code: name.slice(-6).toUpperCase(), teacherId: t._id, students, archivedAt } as object);
  const [x, y] = [await make("Class AAAAAA", [s1._id]), await make("Class BBBBBB", [s2._id])]; await make("Class OLDOLD", [s1._id], new Date());
  a = String(x._id); b = String(y._id);
  for (const [batch, title] of [[x, "For A"], [y, "For B"]] as const) {
    await Classwork.create({ batch: batch._id, createdBy: t._id, type: "assignment", status: "published", title } as object);
    await Exam.collection.insertOne({ title: `Exam ${title}`, subject: "Python", status: "published", examType: "classroom", batches: [batch._id], startDate: new Date(Date.now() - 1000), endDate: null, duration: 30, teacherId: t._id } as object);
  }
  const marks = [{ student: s1._id, mark: "present" }];
  await Register.collection.insertMany([{ _id: `${a}:2026-12-01`, held: true, note: "", marks }, { _id: `${a}:2026-12-02`, held: true, note: "", marks: [{ student: s1._id, mark: "absent" }] }, { _id: `${b}:2026-12-01`, held: true, note: "", marks }] as never[]);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("what classmates share never reaches another class", async () => {
  for (let i = 0; i < 2; i++) {
    const [one, two] = await Promise.all([studentHome(asha), studentHome(ravi)]);
    expect(one.todo.map((t) => t.title).sort()).toEqual(["Exam For A", "For A"]); expect(two.todo.map((t) => t.title).sort()).toEqual(["Exam For B", "For B"]);
  }
});
test("leaving a class takes its work off the home page at once, even while the list is still shared", async () => {
  await Batch.updateOne({ _id: b }, { $pull: { students: new Types.ObjectId(ravi.id) } });
  expect((await studentHome(ravi)).todo).toEqual([]);
});
test("archived classes stay apart from the current ones", async () => {
  expect((await listClasses(asha)).map((c) => c.name)).toEqual(["Class AAAAAA"]); expect((await listClasses(asha, true)).map((c) => c.name)).toEqual(["Class OLDOLD"]);
  expect((await listClasses(asha))[0]!.teacher).toBe("Kavita Joshi");
});
test("a hidden photo is gone on the next page view", async () => {
  await User.updateOne({ _id: teacher }, { $set: { photo: "https://x.test/p.jpg" } }); expect((await facesOf([teacher])).get(String(teacher))!.photo).toBe("https://x.test/p.jpg");
  await User.updateOne({ _id: teacher }, { $set: { photo: "" } }); expect((await facesOf([teacher, teacher])).get(String(teacher))!.photo).toBe("");
});
test("attendance for several classes at once is the same as one by one", async () => {
  expect(await myAttendanceIn([a, b], asha.id)).toEqual([await myAttendance(a, asha.id), await myAttendance(b, asha.id)]);
  expect(await myAttendanceIn([a], asha.id)).toMatchObject([{ held: 2, attended: 1 }]); expect(await myAttendanceIn([], asha.id)).toEqual([]);
});
test("the block that lands when an exam is handed in is the one Home shows next", async () => {
  const { blocksOf, studentBoard } = await import("@/server/student-home"), home = async () => (await studentBoard(asha, await studentHome(asha), [])).blocks;
  expect(await blocksOf(asha.id)).toBe(1); expect(await home()).toBe(1); // One class attended.
  const exam = (await Exam.findOne({ title: "Exam For A" }))!._id, row = (status: string, attemptNo: number) => ({ studentId: asha.id, examId: exam, status, attemptNo, startedAt: new Date(), submittedAt: new Date(), totalMarks: 2, answers: [] }) as object;
  const open = await Attempt.create(row("in-progress", 2)); await AttemptArchive.create(row("submitted", 1)); await LabDay.create([{ _id: `${asha.id}:2026-12-01`, seconds: 3600 }, { _id: `${asha.id}:2026-12-02`, seconds: 1 }] as object[]);
  const before = await blocksOf(asha.id); expect(before).toBe(3); expect(await home()).toBe(3); // And an earlier try, and one day of coding. The exam that is still being written doesn't count yet.
  await Attempt.updateOne({ _id: open._id }, { status: "submitted" }); expect(await blocksOf(asha.id)).toBe(before + 1); expect(await home()).toBe(before + 1);
});
