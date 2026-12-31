import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { dayKey } from "@/lib/format";
import { Batch, LiveSession, Member, Presence, Register, Solve, Subject, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";

let me: ReadyUser;
vi.mock("@/lib/db", () => ({ connectDb: async () => mongoose }));
vi.mock("next/cache", async (load) => ({ ...(await load<object>()), revalidatePath: () => {} }));
vi.mock("@/lib/session", async (load) => ({ ...(await load<object>()), requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new Error("not for this role"); return me; } }));
// Each question here is asked afresh.
vi.mock("@/lib/cached", () => ({ cached: (_: string, __: number, load: () => unknown) => load() }));
const { aboutYou } = await import("@/server/aethria-you"), { chooseCall } = await import("@/server/actions/account");

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
const make = async (name: string, role: Role) => ({ id: String(((await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId })._id), name, role, approved: true }) as unknown as ReadyUser;

test("a teacher hears about their own classes, management about all of them, and a student only about themself", async () => {
  const [omkar, kavita, pooja, asha, ravi, meera] = await Promise.all([make("Omkar Joshi", "teacher"), make("Kavita Joshi", "teacher"), make("Pooja Mane", "management"), make("Asha Verma", "student"), make("Ravi Singh", "student"), make("Meera Rao", "student")]);
  const subject = await Subject.create({ name: "Java", createdBy: omkar.id } as object) as unknown as { _id: Types.ObjectId }, room = async (code: string, teacher: ReadyUser, students: ReadyUser[]) => String(((await Batch.create({ name: code, code, teacherId: teacher.id, subjectId: subject._id, students: students.map((s) => s.id) } as object)) as unknown as { _id: Types.ObjectId })._id);
  const [a, b] = [await room("AAAAAA", omkar, [asha, ravi]), await room("BBBBBB", kavita, [meera])], today = dayKey(new Date());
  await Register.create([{ _id: `${a}:${today}`, held: true, by: omkar.id }, { _id: `${b}:${today}`, held: true, by: kavita.id }] as object[]);
  await LiveSession.create({ batch: b, teacher: kavita.id } as object);
  await Presence.create([asha, ravi, meera].map((s) => ({ _id: s.id, path: "/notes", at: new Date(), since: new Date() })) as object[]);
  await Solve.create([{ _id: `${asha.id}:two-sum:java`, user: asha.id, problem: "two-sum", lang: "java", solvedAt: new Date() }, { _id: `${asha.id}:two-sum:python`, user: asha.id, problem: "two-sum", lang: "python", solvedAt: new Date() }, { _id: `${asha.id}:fizz:java`, user: asha.id, problem: "fizz", lang: "java", solvedAt: null }] as object[]);
  const t = (await aboutYou(omkar)).jokes.join(" "); expect(t).toMatch(/1 class held today/); expect(t).toMatch(/2 students online/); expect(t).not.toMatch(/live/);
  const m = (await aboutYou(pooja)).jokes.join(" "); expect(m).toMatch(/2 classes held today/); expect(m).toMatch(/3 students online/); expect(m).toMatch(/1 class live right now/);
  const s = await aboutYou(asha); expect(s).toMatchObject({ you: "Asha", ask: false }); expect(s.jokes.join(" ")).toMatch(/1 problem solved/); expect(s.jokes.join(" ")).not.toMatch(/online|held/);
});
test("Aethria asks staff once, says what they chose, and lets no student choose a title", async () => {
  me = await make("Kiran Rao", "teacher"); expect(await aboutYou(me)).toMatchObject({ you: "Kiran", ask: true });
  expect(await chooseCall({ call: "maam" })).toMatchObject({ ok: true, data: { you: "Kiran Ma’am" } }); expect(await aboutYou(me)).toMatchObject({ you: "Kiran Ma’am", ask: false });
  expect(await chooseCall({ call: "name" })).toMatchObject({ ok: true }); expect(await aboutYou(me)).toMatchObject({ you: "Kiran", ask: false });
  expect((await chooseCall({ call: "boss" })).ok).toBe(false);
  me = await make("Dev Shah", "student"); expect((await chooseCall({ call: "sir" })).ok).toBe(false); expect(await Member.exists({ _id: me.id })).toBeNull();
});
