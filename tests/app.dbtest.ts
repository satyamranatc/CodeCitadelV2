import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { dropAll, dropSheetKey, dropToken, hashOf, makeCode, makeSheetKey, readSheetKey, readToken, trade } from "@/lib/app-token";
import type * as A from "@/lib/app-api";
import { AppSession, Attempt, Batch, Classwork, Comment, Exam, Question, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { view } from "@/server/app-views";
import { classesForSheet } from "@/server/sheet";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
let sent = new Headers({ "x-app-version": "1.4.0" });
vi.mock("next/headers", () => ({ headers: async () => sent }));
vi.mock("@/lib/app-release", () => ({ APP_VERSION: "1.4.0", GET_APP: "/get-app" }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, toSession: (u: { role: Role; rollNumber: string }) => ({ role: u.role, rollNumber: u.rollNumber }), isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, getUser: async () => me, requireUser: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const see = async <T>(u: ReadyUser, path: string) => { me = u; return (await view(path.split("/"), new URLSearchParams())) as T; };
const idOf = (d: unknown) => String((d as { _id: Types.ObjectId })._id);
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a sign-in code works once, only with the phone's own secret, and only a hash is stored", async () => {
  const u = await make("student"), verifier = randomBytes(32).toString("base64url");
  const stolen = await makeCode(u.id, true, hashOf(verifier));
  expect(await trade(stolen, randomBytes(32).toString("base64url"))).toBeNull();
  expect(await trade(stolen, verifier)).toBeNull(); // a wrong try burns it
  const code = await makeCode(u.id, true, hashOf(verifier)), both = await Promise.all([trade(code, verifier), trade(code, verifier)]);
  const token = both.find(Boolean)!;
  expect(both.filter(Boolean)).toHaveLength(1);
  expect(String((await readToken(token))?.user)).toBe(u.id);
  expect(JSON.stringify(await AppSession.find().lean())).not.toContain(token);
  const late = await makeCode(u.id, true, hashOf(verifier));
  expect(await readToken(late)).toBeNull(); // a code is not a token
  await AppSession.updateOne({ _id: hashOf(late) }, { expiresAt: new Date(Date.now() - 1000) });
  expect(await trade(late, verifier)).toBeNull();
  await dropToken(token);
  expect(await readToken(token)).toBeNull();
  await dropAll(u.id);
  expect(await AppSession.countDocuments({ user: u.id })).toBe(0);
});

test("screens show only what that person may see", async () => {
  const [teacher, other, asha, outsider] = await Promise.all([make("teacher"), make("teacher"), make("student"), make("student")]);
  const c = idOf(await Batch.create({ name: "T", code: "APP123", teacherId: teacher.id, students: [asha.id] } as object));
  for (const who of [other, outsider]) for (const p of ["", "/classwork", "/people", "/syllabus", "/notes"]) expect(await see(who, `classes/${c}${p}`)).toBeNull();
  expect((await see<A.Stream>(asha, `classes/${c}`)).head).toMatchObject({ code: "", canTeach: false });
  expect((await see<A.Stream>(teacher, `classes/${c}`)).head.code).toBe("APP123");
  expect((await see<A.People>(asha, `classes/${c}/people`)).students[0]!.email).toBe("");

  const draft = idOf(await Classwork.create({ batch: c, type: "assignment", title: "D", status: "draft", createdBy: teacher.id } as object));
  expect(await see(asha, `classes/${c}/classwork/${draft}`)).toBeNull();
  const work = idOf(await Classwork.create({ batch: c, type: "assignment", title: "W", status: "published", createdBy: teacher.id } as object));
  await Submission.create({ classwork: work, batch: c, student: asha.id, text: "unfinished", status: "draft" } as object);
  expect((await see<A.Work>(teacher, `classes/${c}/classwork/${work}`)).students[0]!.submission).toBeNull();
  expect((await see<A.Work>(asha, `classes/${c}/classwork/${work}`)).mine?.text).toBe("unfinished");
  expect((await see<A.Work>(asha, `classes/${c}/classwork/${work}`)).students).toEqual([]);

  // A private question reaches the teacher, and never a classmate.
  const ravi = await make("student");
  await Batch.updateOne({ _id: c }, { $addToSet: { students: ravi.id } });
  await Comment.create({ batch: c, parent: work, text: "secret", author: asha.id, privateFor: asha.id } as object);
  expect((await see<A.Work>(teacher, `classes/${c}/classwork/${work}`)).students.find((s) => s.id === asha.id)!.comments[0]!.text).toBe("secret");
  expect((await see<A.Work>(asha, `classes/${c}/classwork/${work}`)).privateComments).toHaveLength(1);
  expect(JSON.stringify(await see(ravi, `classes/${c}/classwork/${work}`))).not.toContain("secret");
});

test("the answer key reaches a phone only when the teacher's rule allows it", async () => {
  const [teacher, other, asha, ravi] = await Promise.all([make("teacher"), make("teacher"), make("student"), make("student")]);
  const c = idOf(await Batch.create({ name: "T", code: "APP124", teacherId: teacher.id, students: [asha.id, ravi.id] } as object));
  const e = idOf(await Exam.create({ title: "E", subject: "P", class: "T", teacherId: teacher.id, duration: 30, status: "published", startDate: new Date(Date.now() - 1e6), batches: [c], answerVisibility: "never", maxAttempts: 1 } as object));
  const q = idOf(await Question.create({ examId: e, question: "1+1", questionType: "text", options: [{ id: "A", text: "1" }, { id: "B", text: "2" }], correctAnswer: "B", marks: 1, explanation: "Because" } as object));
  const a = idOf(await Attempt.create({ studentId: asha.id, examId: e, status: "submitted", startedAt: new Date(), submittedAt: new Date(), totalMarks: 1, answers: [{ questionId: q, selectedAnswer: "A" }] } as object));
  const mine = await see<A.AttemptView>(asha, `attempts/${a}`);
  expect(mine.items[0]).toMatchObject({ right: "", explanation: "", verdict: "", chosen: "A" });
  expect(mine.keyRule).toBe("never");
  expect((await see<A.AttemptView>(teacher, `attempts/${a}`)).items[0]).toMatchObject({ right: "B", explanation: "Because" });
  expect(await see(ravi, `attempts/${a}`)).toBeNull();
  expect(await see(other, `attempts/${a}`)).toBeNull();
  expect(await see(other, `exams/${e}`)).toBeNull();
  await Exam.updateOne({ _id: e }, { answerVisibility: "after-submit" });
  expect((await see<A.AttemptView>(asha, `attempts/${a}`)).items[0]!.right).toBe("B");
  await Attempt.updateOne({ _id: a }, { status: "in-progress" });
  expect((await see<A.AttemptView>(asha, `attempts/${a}`)).items).toEqual([]);
  await expect(see(asha, "community")).rejects.toThrow("until your exam ends");
});

test("the attendance key reads only its owner's own classes, and opens nothing else", async () => {
  const [admin, other, asha] = await Promise.all([make("admin"), make("teacher"), make("student")]);
  await Batch.create([{ name: "Mine", code: "SHEET1", teacherId: admin.id, students: [asha.id] }, { name: "Not mine", code: "SHEET2", teacherId: other.id, students: [asha.id] }, { name: "Old", code: "SHEET3", teacherId: admin.id, students: [], archivedAt: new Date() }] as object[]);
  await User.updateOne({ _id: admin.id }, { rollNumber: "STU-342695" });
  const first = await makeSheetKey(admin.id), key = await makeSheetKey(admin.id), seen = await classesForSheet(key);
  expect(seen.classes.map((c) => c.name)).toEqual(["Mine"]);
  expect(seen.classes[0].students).toEqual([{ id: asha.id, name: "student" }]);
  expect(JSON.stringify(seen)).not.toContain("@");
  expect(await readToken(key)).toBeNull(); // can't sign in as the owner
  await expect(classesForSheet(first)).rejects.toThrow(); // replaced
  await expect(classesForSheet("")).rejects.toThrow();
  for (const u of [other, await make("admin")]) await expect(classesForSheet(await makeSheetKey(u.id))).rejects.toThrow(); // staff, but not the owner
  await dropAll(admin.id);
  expect(await readSheetKey(key)).not.toBeNull(); // signing phones out leaves it
  await dropSheetKey(admin.id);
  await expect(classesForSheet(key)).rejects.toThrow();
});

test("only a student on an old app is told to install the new one", async () => {
  const asha = await make("student"), cards = async () => (await see<A.StudentHome>(asha, "home")).cards.filter((c) => c.key === "app1.4.0");
  expect(await cards()).toHaveLength(0);
  sent = new Headers();
  expect(await cards()).toMatchObject([{ kind: "notice", href: "/get-app" }]);
});
