import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Batch, Exam, Presence, User } from "@/lib/models";
import { seen, seenInApp, whoIsOnline } from "@/server/presence";

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
const make = async (name: string, role: string) => String(((await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId })._id);
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("everyone who is here shows up with their role and what they have open, and moves to the other list when they leave", async () => {
  const [asha, meera, faiz] = await Promise.all([make("Asha", "student"), make("Meera", "teacher"), make("Faiz", "fellowship")]), exam = await Exam.create({ title: "Loops test", teacherId: meera, class: "T", subject: "Python", duration: 10, startDate: new Date() } as object), room = await Batch.create({ name: "Python A", code: "PYA1", teacherId: meera } as object);
  await Promise.all([seen(asha, `/exams/${String(exam._id)}/take`), seen(meera, `/classes/${String(room._id)}/people/${asha}`), seenInApp(faiz)]);
  let now = await whoIsOnline(); expect(now.here.map((p) => [p.name, p.role, p.text, p.about])).toEqual([["Asha", "student", "Writing an exam", "Loops test"], ["Faiz", "fellowship", "Using the phone app", ""], ["Meera", "teacher", "In a class", "Python A"]]);
  expect((await Presence.findById(meera).lean())!.path).not.toContain(asha); expect(JSON.stringify(now)).not.toContain("@example.com");
  await Presence.updateOne({ _id: asha }, { $set: { at: new Date(Date.now() - 600_000), since: new Date(Date.now() - 900_000) } }); now = await whoIsOnline(); expect(now.here).toHaveLength(2); expect(now.left).toMatchObject([{ name: "Asha", since: 5 }]);
  await seen(asha, "/dashboard"); now = await whoIsOnline(); expect(now.here.find((p) => p.id === asha)).toMatchObject({ since: 0, text: "On the home page" }); expect(now.left).toEqual([]);
});
