import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { topicOf } from "@/lib/dsa";
import { Post, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { learnDsa } from "@/server/actions/dsa";
import { dsaProgress } from "@/server/dsa";
import { eraseStudent } from "@/server/erase";
import { Journey, journeyOf } from "@/server/path";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => ({ AuthError: class extends Error {}, requirePageUser: async () => me, requireUser: async () => me }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role: "student", isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role: "student" } as ReadyUser; };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a DSA topic is ticked only for right answers, only for that student, and is separate from the courses", async () => {
  const asha = await make("Asha"), ravi = await make("Ravi"), right = topicOf("stacks")!.quiz.map((q) => q.right); me = asha;
  expect(await learnDsa({ topic: "stacks", answers: right.map((x) => (x + 1) % 4) })).toMatchObject({ ok: false }); expect(await learnDsa({ topic: "stacks", answers: [] })).toMatchObject({ ok: false }); expect(await learnDsa({ topic: "__proto__", answers: right })).toMatchObject({ ok: false });
  expect((await dsaProgress(asha.id)).known.size).toBe(0);
  expect(await learnDsa({ topic: "stacks", answers: right })).toMatchObject({ ok: true }); expect(await learnDsa({ topic: "stacks", answers: right })).toMatchObject({ ok: true });
  const p = await dsaProgress(asha.id); expect([...p.known]).toEqual(["stacks"]); expect(p.next!.slug).toBe("arrays");
  expect((await dsaProgress(ravi.id)).known.size).toBe(0); expect((await journeyOf(asha.id, "git")).done).toEqual({});
});
test("a locked student can't tick topics, and a post opens it again", async () => {
  const kabir = await make("Kabir"), right = topicOf("arrays")!.quiz.map((q) => q.right); me = kabir;
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 8 * 86_400_000 });
  expect(await learnDsa({ topic: "arrays", answers: right })).toMatchObject({ ok: false, message: expect.stringContaining("community") }); vi.useRealTimers();
  await Post.create({ author: kabir.id, text: "Today I learnt how arrays work" } as object); expect(await learnDsa({ topic: "arrays", answers: right })).toMatchObject({ ok: true });
});
test("deleting an account takes its course and DSA progress with it, and nobody else's", async () => {
  const gone = await make("Gone"), stays = await make("Stays");
  await Journey.create([gone, stays].flatMap((u) => ["dsa", "git"].map((p) => ({ _id: `${u.id}:${p}`, done: { arrays: 1 }, tries: {}, at: new Date() }))) as object[]);
  await eraseStudent(gone.id, String(new Types.ObjectId()));
  expect(await Journey.countDocuments({ _id: { $regex: `^${gone.id}:` } } as object)).toBe(0); expect(await Journey.countDocuments({ _id: { $regex: `^${stays.id}:` } } as object)).toBe(2);
});
