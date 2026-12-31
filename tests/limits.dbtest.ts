import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Lab, Post, Solve, User } from "@/lib/models";
import { AI_A_DAY, aiDay } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { createPost } from "@/server/actions/community";
import { deleteLab, saveLab } from "@/server/actions/labs";
import { hear, SPEECH_A_DAY } from "@/server/career/speech";
import { roomFor } from "@/server/room";
import { unlockOf } from "@/server/unlock";

let me: ReadyUser, verdict: { ok: boolean; why: string } | null = null;
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/ai", async (real) => ({ ...(await real<object>()), aiConfigured: () => true, groqKeys: () => ["made-up"], screenText: async () => verdict, screenPhoto: async () => verdict }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {} class ForbiddenError extends AuthError {}
  return { AuthError, ForbiddenError, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new ForbiddenError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const DAY = 86_400_000, good = "Today I learnt how loops work in Python and wrote one";
/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async () => { const u = (await User.create({ name: "Asha", email: `${new Types.ObjectId()}@example.com`, role: "student", isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; await klass(String(u._id)); return { id: String(u._id), name: "Asha", role: "student" } as ReadyUser; };
const later = async (ms: number, f: () => Promise<void>) => { vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + ms }); try { await f(); } finally { vi.useRealTimers(); } };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { me = await make(); verdict = null; });
afterAll(async () => { vi.unstubAllGlobals(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("when our check is away, a good post isn't published but keeps practice open for a day", async () => {
  await later(8 * DAY, async () => {
    expect((await unlockOf(me))?.open).toBe(false);
    expect(await createPost({ text: "hi all" })).toMatchObject({ ok: false }); expect((await unlockOf(me))?.open).toBe(false); // too short to count
    expect(await createPost({ text: good })).toMatchObject({ ok: false, message: expect.stringContaining("stay open for a day") });
    expect((await unlockOf(me))?.open).toBe(true); expect(await Post.countDocuments({ author: me.id })).toBe(0);
  });
  await later(10 * DAY + 1000, async () => expect((await unlockOf(me))?.open).toBe(false));
});
test("a post that is refused for what it says opens nothing", async () => {
  verdict = { ok: false, why: "ABUSE" };
  await later(8 * DAY, async () => { expect(await createPost({ text: good })).toMatchObject({ ok: false }); expect((await unlockOf(me))?.open).toBe(false); });
});
test("one person's programs can't fill the database, and what they have stays theirs", async () => {
  const save = (id: string, n: number) => saveLab({ id, title: "Big", lang: "python", task: "", files: [{ name: "main.py", content: "अ".repeat(n) }] }), ids = Array.from({ length: 12 }, () => String(new Types.ObjectId()));
  const saved: string[] = []; let why = ""; for (const id of ids) { const r = await save(id, 164_000); if (r.ok) saved.push(id); else why = r.message; }
  expect(saved).toHaveLength(10); expect(why).toContain("full"); // 492,000 bytes each
  expect(await save(saved[0]!, 164_000)).toMatchObject({ ok: true }); expect(await save(saved[0]!, 199_000)).toMatchObject({ ok: false }); // the same again, but not more
  expect(await save(ids[11]!, 500)).toMatchObject({ ok: true }); // a normal program still fits
  await deleteLab({ id: saved[1]! }); expect(await save(ids[10]!, 164_000)).toMatchObject({ ok: true });
  me = await make(); expect(await save(String(new Types.ObjectId()), 164_000)).toMatchObject({ ok: true });
  await Lab.deleteMany({});
});
test("someone already over the limit can make things shorter, but not longer", async () => {
  await Solve.insertMany(Array.from({ length: 12 }, (_, i) => ({ _id: `${me.id}:p${i}:c`, user: me.id, problem: `p${i}`, lang: "c", code: "x".repeat(500_000), at: new Date() })) as object[]);
  const fits = (n: number) => roomFor(Solve, me.id, `${me.id}:p0:c`, "x".repeat(n)).then(() => true, () => false);
  expect([await fits(3000), await fits(400_000), await fits(600_000)]).toEqual([true, true, false]);
});
test("a day has room for so many recordings each, and a refused one costs the others nothing", async () => {
  let asked = 0; vi.stubGlobal("fetch", async () => { asked++; return Response.json({ text: "Yes, I did.", duration: 2 }); });
  const say = (id: string) => hear(id, new File([new Uint8Array(4000)], "a.webm", { type: "audio/webm" }), "A talk.", "english").then((r) => r.text, (e: Error) => e.message);
  for (let i = 0; i < SPEECH_A_DAY; i++) expect(await say(me.id)).toBe("Yes, I did.");
  expect(await say(me.id)).toContain("Type your answers"); expect(asked).toBe(SPEECH_A_DAY); expect(await say(String(new Types.ObjectId()))).toBe("Yes, I did.");
  await later(DAY, async () => expect(await say(me.id)).toBe("Yes, I did."));
});
test("everything asked of the AI in a day counts together, and what is refused isn't used", async () => {
  const ask = (by?: number) => aiDay(me.id, by).then(() => true, () => false);
  for (let i = 0; i < AI_A_DAY - 3; i++) await aiDay(me.id);
  expect([await ask(6), await ask(), await ask(), await ask(), await ask()]).toEqual([false, true, true, true, false]);
});
