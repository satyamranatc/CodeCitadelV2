import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Talk } from "@/lib/models";
import { keepAnswer, myTalks } from "@/server/communication";

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
beforeAll(async () => { await mongoose.connect(uri); await Talk.deleteMany({}); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const answer = (score: number | null, wrong = "") => ({ said: "I goes", right: "Clear", wrong, nicer: "I go", score }), about = { mode: "english" as const, topic: "Your day", lang: "english" };
test("answers collect in their own talk, newest first, and only for the person who spoke", async () => {
  const asha = String(new Types.ObjectId()), ravi = String(new Types.ObjectId());
  await keepAnswer(asha, 1_700_000_000_000, about, answer(6, "Use go")); await keepAnswer(asha, 1_700_000_000_000, about, answer(9)); await keepAnswer(asha, 1_800_000_000_000, { ...about, mode: "explain" }, answer(null));
  await keepAnswer(ravi, 1_700_000_000_000, about, answer(1));
  const mine = await myTalks(asha);
  expect(mine.map((t) => [t.mode, t.notes.answers, t.notes.score])).toEqual([["explain", 1, null], ["english", 2, 7.5]]);
  expect(mine[1]!.notes.fixes).toEqual([{ id: "0", said: "I goes", wrong: "Use go", nicer: "I go" }]);
  expect(await myTalks(ravi)).toHaveLength(1); expect(await myTalks(String(new Types.ObjectId()))).toEqual([]);
});
