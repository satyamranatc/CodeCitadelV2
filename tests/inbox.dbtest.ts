import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/messages/route";
import { Attempt, Batch, Chat, Exam, Member, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import * as act from "@/server/actions/messages";

let me: ReadyUser, reads = 0;
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, screenText: async () => ({ ok: true, why: "" }), screenPhoto: async () => ({ ok: true, why: "" }), askGroq: async () => null }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, requirePollingUser: async () => me, requireUser: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; if (role === "student") await klass(String(u._id)); return { id: String(u._id), name, role } as ReadyUser; };
const look = async (q: Record<string, string>) => { reads = 0; const r = await GET(new Request(`https://site.example/api/messages?${new URLSearchParams(q)}`)); return { status: r.status, reads, ...((await r.json()) as { rows: { last: string; unread: number }[] | null; following: { person: { id: string } }[] | null; lv: string }) }; };
let asha: ReadyUser, ravi: ReadyUser;
const says = async (from: ReadyUser, to: ReadyUser, text: string) => { const was = me; me = from; expect((await act.sendMessage({ id: to.id, text })).ok).toBe(true); me = was; };
beforeAll(async () => { await mongoose.connect(uri, { monitorCommands: true }); await mongoose.connection.dropDatabase(); mongoose.connection.getClient().on("commandStarted", (e) => { if (["find", "aggregate", "count"].includes(e.commandName)) reads++; }); });
beforeEach(async () => { await mongoose.connection.dropDatabase(); [asha, ravi] = await Promise.all([make("student", "Asha Rao"), make("student", "Ravi Jain")]); await Member.create([{ _id: asha.id, following: [ravi.id] }, { _id: ravi.id, following: [asha.id] }] as object[]); me = asha; });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("an open inbox where nothing happens costs one read, and everything new still arrives", async () => {
  await says(ravi, asha, "Hello");
  const all = await look({ list: "1", people: "1" }); expect(all.rows).toMatchObject([{ last: "Hello", unread: 1 }]); expect(all.following!.map((f) => f.person.id)).toEqual([ravi.id]);
  const quiet = await look({ list: "1", lv: all.lv }); expect(quiet).toMatchObject({ rows: null, following: null, lv: all.lv, reads: 1 });
  await says(ravi, asha, "Are you there?"); const more = await look({ list: "1", lv: all.lv }); expect(more.rows).toMatchObject([{ last: "Are you there?", unread: 2 }]); expect(more.following).toBeNull();
  // Read in another tab, or gone after six hours: both change the list as well.
  await act.readChat({ id: ravi.id }); const read = await look({ list: "1", lv: more.lv }); expect(read.rows).toMatchObject([{ unread: 0 }]);
  await Chat.updateMany({}, { $set: { "last.at": new Date(Date.now() - 7 * 3600_000) } }, { timestamps: false }); expect((await look({ list: "1", lv: read.lv })).rows).toEqual([]);
});
test("a page that was open before the update keeps working, and a list is never given out during an exam", async () => {
  await says(ravi, asha, "Hello"); expect(await look({ list: "1" })).toMatchObject({ rows: [{ last: "Hello" }], following: null });
  const exam = (await Exam.collection.insertOne({ title: "Test", kind: "exam", duration: 30 } as never)).insertedId; await Attempt.collection.insertOne({ examId: exam, studentId: new Types.ObjectId(asha.id), status: "in-progress", startedAt: new Date() } as never);
  for (const q of [{ list: "1" }, { list: "1", lv: "a".repeat(16) }, { list: "1", people: "1" }] as Record<string, string>[]) { const r = await look(q); expect(r.status).toBe(400); expect(r.rows).toBeUndefined(); }
});
