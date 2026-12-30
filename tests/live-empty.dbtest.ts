import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { dayKey } from "@/lib/format";
import { liveSessionMinutes } from "@/lib/management-analytics";
import { Batch, LiveActivity, LiveSession, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { LiveSessionDoc, RegisterDoc, Role } from "@/lib/types";
import { GET as liveOnce } from "@/app/api/live/[batchId]/route";
import { GET as stream } from "@/app/api/live/[batchId]/stream/route";
import { endLive, joinLive, sayLive, startLive } from "@/server/actions/live";
import { rollsDue } from "@/server/auto-roll";
import { listClasses } from "@/server/classes";
import { activeSession, endEmpty, liveState, someoneHere } from "@/server/live";

// Before anything is loaded: the models take the clock they find, and it must be this one.
vi.hoisted(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => unknown) => load() }));
vi.mock("@/server/push", () => ({ push: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: who, requirePollingUser: who, requirePageUser: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const day = dayKey(new Date()), clock = (t: string) => vi.setSystemTime(new Date(`${day}T${t}+05:30`)), at = (t: string) => new Date(`${day}T${t}+05:30`);
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const as = async <T,>(who: ReadyUser, f: () => Promise<T>) => { me = who; return f(); };
let kavita: ReadyUser, asha: ReadyUser, id: string;
const one = async () => (await LiveSession.findOne({ batch: id }).sort({ _id: -1 }).lean<LiveSessionDoc>())!, start = () => as(kavita, () => startLive({ id })), here = async () => { await someoneHere((await one())._id); };
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  clock("10:00:00"); await mongoose.connection.dropDatabase(); kavita = await make("Kavita", "teacher"); asha = await make("Asha");
  id = String(((await Batch.create({ name: "Python", code: "PY1234", teacherId: kavita.id, students: [asha.id], autoRoll: false } as object)) as unknown as { _id: Types.ObjectId })._id);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("ten minutes after the last person has left, the class ends, and its time is counted to when they left", async () => {
  await start(); await LiveActivity.create({ session: (await one())._id, batch: id, type: "mcq", question: "Q", options: [], correctAnswer: "A" } as object);
  for (const t of ["10:01:00", "10:10:00", "10:19:00", "10:28:30", "10:38:00"]) { clock(t); await here(); }
  clock("10:47:30"); await endEmpty(); expect((await one()).status).toBe("live");
  clock("10:48:00"); await endEmpty(); const s = await one();
  expect(s).toMatchObject({ status: "ended", endReason: "empty", endedAt: at("10:38:00") }); expect(liveSessionMinutes(s.startedAt, s.endedAt)).toBe(38);
  expect(await LiveActivity.countDocuments({ status: "open" })).toBe(0);
});
test("one person is enough, whoever it is, and a lost connection of some minutes ends nothing", async () => {
  await start(); clock("10:05:00"); await as(asha, () => joinLive({ id })); await here(); // the teacher has gone, one student waits
  clock("10:14:50"); await endEmpty(); await here(); clock("10:24:40"); await endEmpty(); expect((await one()).status).toBe("live"); expect((await liveState(id, asha.id, false)).live).toBe(true);
  await as(kavita, () => sayLive({ id, text: "I am back" })); clock("10:34:30"); expect(await activeSession(id)).not.toBeNull();
});
test("whoever comes after the end finds it ended, even when nobody noticed for hours, and can't wake it up", async () => {
  await start(); clock("10:03:00"); await here(); clock("13:00:00");
  await here(); expect((await listClasses(asha)).map((c) => c.live)).toEqual([false]);
  expect(await activeSession(id)).toBeNull(); expect((await one()).endedAt).toEqual(at("10:03:00"));
  // The next one starts fresh.
  await start(); const s = await one(); expect(s.status).toBe("live"); expect(s.startedAt).toEqual(at("13:00:00")); expect((await listClasses(asha)).map((c) => c.live)).toEqual([true]);
});
test("a class that is waiting for its attendance card isn't empty, though everybody is in the room", async () => {
  await Batch.updateOne({ _id: id }, { autoRoll: true }); await start();
  clock("10:10:00"); await endEmpty(); await rollsDue(); expect((await one()).roll?.closedAt).toBeNull();
  clock("10:20:00"); await endEmpty(); await rollsDue(); expect((await one()).roll?.closedAt).toBeInstanceOf(Date); expect((await one()).status).toBe("live");
  clock("10:25:00"); await endEmpty(); expect((await one()).status).toBe("ended");
});
/** Opens the class's stream as the page does, and gives back how to close it. */
const look = async (who: ReadyUser, until: (s: { live: boolean; joined: boolean }) => boolean = () => true) => {
  const c = new AbortController(), r = await as(who, () => stream(new Request(`http://localhost/api/live/${id}/stream`, { signal: c.signal }), { params: Promise.resolve({ batchId: id }) }));
  const read = r.body!.getReader(); await read.read();
  // The first word may be a second old.
  for (;;) { const text = new TextDecoder().decode((await read.read()).value); if (!text.startsWith("data: ")) continue; const state = JSON.parse(text.slice(6)) as { live: boolean; joined: boolean }; if (until(state)) return { state, leave: () => c.abort() }; }
};
test("the teacher's open page keeps the class going by itself, and one from before this was kept isn't ended by it", async () => {
  await start(); await LiveSession.updateOne({ batch: id }, { $unset: { emptyAt: 1 } }); clock("10:30:00"); await endEmpty(); expect(await activeSession(id)).not.toBeNull();
  const page = await look(kavita);
  await vi.waitFor(async () => expect(+(await one()).emptyAt!).toBeGreaterThanOrEqual(+at("10:40:00")), { timeout: 4000 }); page.leave(); expect(page.state.live).toBe(true);
  await as(kavita, () => endLive({ id })); expect((await one()).endReason).toBe("manual");
});
test("a student who only looks around isn't in the class: not joined, not marked, and the class doesn't wait for them", async () => {
  await start(); clock("10:05:00"); const page = await look(asha), once = await as(asha, () => liveOnce(new Request(`http://localhost/api/live/${id}`), { params: Promise.resolve({ batchId: id }) }));
  expect(page.state).toMatchObject({ live: true, joined: false }); expect(await once.json()).toMatchObject({ joined: false }); page.leave();
  const s = await one(); expect(s.attendance).toHaveLength(0); expect(await Register.countDocuments({ "marks.student": asha.id } as object)).toBe(0); expect(s.emptyAt).toEqual(at("10:10:00"));
  await as(asha, () => joinLive({ id })); const again = await look(asha, (x) => x.joined);
  await vi.waitFor(async () => expect((await one()).emptyAt).toEqual(at("10:15:00")), { timeout: 4000 }); again.leave();
  expect((await Register.findOne({ "marks.student": asha.id } as object).lean<RegisterDoc>())!.marks.map((m) => m.mark)).toEqual(["online"]);
});
