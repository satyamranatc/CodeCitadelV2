import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Block, Post, User } from "@/lib/models";
import { luckOf } from "@/lib/roam";
import type { ReadyUser } from "@/lib/session";
import { pickToday } from "@/server/pick-reminder";

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
test("on a lucky day a learner hears of one recommendation, never a reported one or one by somebody they blocked", async () => {
  const make = async (name: string, role: string) => ({ id: String(((await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId })._id), name, role }) as ReadyUser;
  const [asha, meera] = await Promise.all([make("Asha", "student"), make("Meera", "teacher")]), days = Array.from({ length: 28 }, (_, i) => `2026-12-${i + 1}`), lucky = days.find((d) => luckOf(`${asha.id}:${d}`) < 1 / 3)!, not = days.find((d) => luckOf(`${asha.id}:${d}`) >= 1 / 3)!;
  expect(await pickToday(asha, lucky)).toBeNull();
  const post = (title: string, over: object = {}) => Post.create({ author: meera.id, kind: "pick", text: title, pick: { type: "book", title, link: "", why: "Good" }, ...over } as object);
  await post("Bad one", { reports: [1, 2, 3].map(() => new Types.ObjectId()) }); expect(await pickToday(asha, lucky)).toBeNull();
  await post("Clean Code"); expect(await pickToday(asha, lucky)).toMatchObject({ type: "book", title: "Clean Code", by: "Meera" }); expect(await pickToday(asha, not)).toBeNull();
  await Block.create({ _id: `${asha.id}:${meera.id}`, by: asha.id, who: meera.id } as object); expect(await pickToday(asha, lucky)).toBeNull();
});
