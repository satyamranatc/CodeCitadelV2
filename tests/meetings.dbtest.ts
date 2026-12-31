import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { AutoRoll, Announcement, Batch, Lab, LiveActivity, LiveMessage, LiveResponse, LiveSession, Meeting, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { LabDoc, LiveSessionDoc, MeetingDoc, Role } from "@/lib/types";
import { GET as liveOnce } from "@/app/api/live/[batchId]/route";
import { GET as doorState } from "@/app/api/meet/[code]/route";
import { POST as saveCode } from "@/app/api/live/[batchId]/code/route";
import { POST as presence } from "@/app/api/classrooms/[id]/live/presence/route";
import { POST as videoPass } from "@/app/api/classrooms/[id]/live/token/route";
import { answerLive, askAttendance, askQuestion, closeQuestion, endLive, joinLive, openLiveLab, sayLive, startLive } from "@/server/actions/live";
import { deleteMeeting, joinMeeting, saveMeeting, startMeeting } from "@/server/actions/meetings";
import { makePass, readPass } from "@/server/meeting-door";
import { listMeetings } from "@/server/meetings";
import { endEmpty } from "@/server/live";
import { eraseStudent } from "@/server/erase";

let me: ReadyUser | null, jar: Record<string, string> = {}, pushes: { to: string[]; title: string; body: string }[] = [], ip = 0;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": `10.0.0.${ip}` }), cookies: async () => ({ get: (k: string) => (jar[k] ? { value: jar[k] } : undefined), set: (k: string, v: string) => { jar[k] = v; } }) }));
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => unknown) => load() }));
vi.mock("@/server/push", () => ({ push: (to: unknown[], p: { title: string; body: string }) => void pushes.push({ to: to.map(String), title: p.title, body: p.body }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error { tried = ""; }
  const who = async (...roles: Role[]) => { if (!me || (roles.length && !roles.includes(me.role))) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: who, requirePollingUser: who, requirePageUser: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role, approved: true } as ReadyUser; };
/** One browser: who is signed in, if anybody, and its own cookies. */
interface Browser { user: ReadyUser | null; jar: Record<string, string> }
const browser = (user: ReadyUser | null = null): Browser => ({ user, jar: {} });
const by = async <T,>(b: Browser, f: () => Promise<T>) => { me = b.user; jar = b.jar; return f(); };
const good = async <T,>(r: Promise<{ ok: boolean; message?: string; data?: T }>) => { const x = await r; if (!x.ok) throw new Error(x.message); return x.data as T; };
const site = (body: object) => new Request("http://x/", { method: "POST", headers: { "sec-fetch-site": "same-origin" }, body: JSON.stringify(body) }), look = async (id: string, query = "") => { const r = await liveOnce(new Request(`http://x/${query}`), { params: Promise.resolve({ batchId: id }) } as never); return { status: r.status, body: (await r.json()) as never as { live: boolean; joined?: boolean; roster?: { name: string }[]; presentCount?: number; activities?: { id: string; responses: number; answers: { name: string }[] }[]; messages?: { name: string; text: string }[]; shared?: { codes: { user: string; files: { content: string }[] }[] } } }; };
let kavita: Browser, pooja: Browser, asha: Browser, ravi: Browser, code: string, id: string;
const session = async () => (await LiveSession.findOne({ batch: id }).sort({ _id: -1 }).lean<LiveSessionDoc>())!;
beforeAll(async () => { vi.stubEnv("AUTH0_SECRET", "only for this test"); await mongoose.connect(uri); });
beforeEach(async () => {
  ip++; pushes = []; await mongoose.connection.dropDatabase(); await Meeting.init();
  kavita = browser(await make("Kavita Joshi", "teacher")); pooja = browser(await make("Pooja Rao", "management")); asha = browser(await make("Asha Verma")); ravi = browser(await make("Ravi Das", "teacher"));
  code = (await good(by(kavita, () => saveMeeting({ title: "Free demo" })))).code; id = String((await Meeting.findOne({ code }).lean<MeetingDoc>())!._id);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("somebody without an account waits, comes in when it starts, and takes part in the question, the chat and the lab", async () => {
  const neeta = browser(), door = async () => ((await (await doorState(new Request("http://x"), { params: Promise.resolve({ code }) } as never)).json()) as { live: boolean }).live;
  expect(await good(by(neeta, () => joinMeeting({ code, name: " Neeta  Sharma " })))).toEqual({ id, live: false }); expect(await door()).toBe(false);
  await good(by(kavita, () => startMeeting({ id }))); expect(await door()).toBe(true);
  expect(await good(by(neeta, () => joinMeeting({ code: code.toUpperCase(), name: "Neeta Sharma" })))).toEqual({ id, live: true });
  // Coming in twice under the same name is one person.
  await good(by(neeta, () => joinMeeting({ code, name: "Neeta Sharma" }))); expect((await session()).attendance.map((a) => a.name)).toEqual(["Neeta Sharma"]);
  expect((await by(neeta, () => look(id))).body).toMatchObject({ live: true, open: true, joined: true, presentCount: 1, roster: [] });

  await good(by(kavita, () => askQuestion({ id, type: "mcq", question: "2+2?", marks: 1, options: [{ id: "A", text: "3" }, { id: "B", text: "4" }], correctAnswer: "B" })));
  const q = String((await LiveActivity.findOne({ batch: id }).lean())!._id);
  await good(by(neeta, () => answerLive({ id, activityId: q, option: "B" }))); await good(by(neeta, () => sayLive({ id, text: "I got it" })));
  const staff = (await by(kavita, () => look(id))).body;
  expect(staff.roster!.map((r) => r.name)).toEqual(["Neeta Sharma"]); expect(staff.activities![0]).toMatchObject({ responses: 1, answers: [{ name: "Neeta Sharma" }] }); expect(staff.messages).toMatchObject([{ name: "Neeta Sharma", text: "I got it" }]);

  await good(by(kavita, () => openLiveLab({ id, lang: "python" }))); const key = (await session()).lab!.key;
  const saved = await by(neeta, () => saveCode(site({ key, files: [{ name: "main.py", content: "print(4)" }] }), { params: Promise.resolve({ batchId: id }) } as never)); expect(saved.status).toBe(200);
  expect((await by(kavita, () => look(id, "?lab=1"))).body.shared!.codes.map((c) => c.files[0]!.content)).toEqual(["print(4)"]);
  // A guest has no Labs page to find it on, so it goes by itself. The code of somebody with an account stays.
  await good(by(asha, () => joinMeeting({ code }))); await by(asha, () => saveCode(site({ key, files: [{ name: "main.py", content: "print(5)" }] }), { params: Promise.resolve({ batchId: id }) } as never));
  const labs = await Lab.find().lean<LabDoc[]>(); expect(labs.map((l) => [l.files[0]!.content, Boolean(l.goneAt)]).sort()).toEqual([["print(4)", true], ["print(5)", false]]);
});
test("nothing of a meeting is attendance: no register, no card in a class, no roll call", async () => {
  await good(by(kavita, () => startMeeting({ id }))); await good(by(asha, () => joinMeeting({ code })));
  await by(asha, () => presence(site({ event: "joined" }), { params: Promise.resolve({ id }) } as never)); expect((await session()).meetJoins ?? []).toEqual([]);
  expect(await by(kavita, () => askAttendance({ id }))).toMatchObject({ ok: false });
  await good(by(kavita, () => endLive({ id })));
  expect(await Promise.all([Register.countDocuments(), Announcement.countDocuments(), AutoRoll.countDocuments()])).toEqual([0, 0, 0]);
  expect(await session()).toMatchObject({ status: "ended", open: true, title: "Free demo" }); expect(pushes).toEqual([]);
});
test("answers given in a meeting are marked, so they count for nobody's points", async () => {
  await good(by(kavita, () => startMeeting({ id }))); await good(by(asha, () => joinMeeting({ code })));
  await good(by(kavita, () => askQuestion({ id, type: "mcq", question: "2+2?", marks: 1, options: [{ id: "A", text: "3" }, { id: "B", text: "4" }], correctAnswer: "B" })));
  const q = String((await LiveActivity.findOne({ batch: id }).lean())!._id); await good(by(asha, () => answerLive({ id, activityId: q, option: "B" })));
  expect(await LiveResponse.countDocuments({ open: true } as object)).toBe(1); expect(await by(kavita, () => answerLive({ id, activityId: q, option: "A" }))).toMatchObject({ ok: false });
});
test("the link stays the same through every change and every time it is held", async () => {
  await good(by(kavita, () => startMeeting({ id }))); await good(by(kavita, () => startMeeting({ id }))); expect(await LiveSession.countDocuments({ batch: id })).toBe(1);
  await good(by(kavita, () => endLive({ id }))); await good(by(kavita, () => saveMeeting({ id, title: "Second demo", at: "2099-01-05T17:00" })));
  const again = browser(); await good(by(kavita, () => startMeeting({ id }))); expect(await good(by(again, () => joinMeeting({ code, name: "Neeta" })))).toEqual({ id, live: true });
  expect(await LiveSession.countDocuments({ batch: id })).toBe(2); expect((await by(kavita, () => listMeetings(kavita.user!)))[0]).toMatchObject({ code, title: "Second demo", live: true, mine: true, at: "2099-01-05T11:30:00.000Z" });
});
test("a guest can do what a guest may, only in the meeting they came to", async () => {
  const neeta = browser(), other = (await good(by(ravi, () => saveMeeting({ title: "Another" })))).code, otherId = String((await Meeting.findOne({ code: other }).lean<MeetingDoc>())!._id);
  const batch = String(((await Batch.create({ name: "Python", code: "PY1234", teacherId: kavita.user!.id, students: [asha.user!.id], autoRoll: false } as object)) as unknown as { _id: Types.ObjectId })._id); await good(by(kavita, () => startLive({ id: batch })));
  await good(by(kavita, () => startMeeting({ id }))); await good(by(ravi, () => startMeeting({ id: otherId }))); await good(by(neeta, () => joinMeeting({ code, name: "Neeta" })));
  for (const place of [batch, otherId]) { expect((await by(neeta, () => look(place))).status).toBe(401); expect(await by(neeta, () => sayLive({ id: place, text: "hello" }))).toMatchObject({ ok: false }); expect(await by(neeta, () => joinLive({ id: place }))).toMatchObject({ ok: false }); }
  for (const f of [() => endLive({ id }), () => openLiveLab({ id, lang: "python" }), () => closeQuestion({ id, activityId: id }), () => startMeeting({ id }), () => deleteMeeting({ id }), () => saveMeeting({ title: "Mine now" }), () => saveMeeting({ id, title: "Mine now" })]) expect(await by(neeta, f)).toMatchObject({ ok: false });
  // A browser that never said its name is nobody, and neither is one with a made up pass.
  expect((await by(browser(), () => look(id))).status).toBe(401); expect((await by({ user: null, jar: { cc_guest: `${neeta.jar.cc_guest!.slice(0, -3)}abc` } }, () => look(id))).status).toBe(401);
  // Another teacher may come and watch, but doesn't run it.
  await good(by(ravi, () => joinMeeting({ code }))); expect(await by(ravi, () => endLive({ id }))).toMatchObject({ ok: false }); expect((await by(ravi, () => look(id))).body).toMatchObject({ joined: true, roster: [] });
  expect(await LiveMessage.countDocuments()).toBe(0);
});
test("the video lets a guest in under the name they gave", async () => {
  const neeta = browser(); await good(by(kavita, () => startMeeting({ id }))); await good(by(neeta, () => joinMeeting({ code, name: "Neeta" })));
  const pass = (b: Browser) => by(b, () => videoPass(site({}), { params: Promise.resolve({ id }) } as never)); const r = await pass(neeta);
  expect(r.status).toBe(200); expect(await r.json()).toMatchObject({ name: "Neeta" }); expect((await pass(browser())).status).toBe(401);
});
test("a guest pass opens one meeting, for thirty days, and can't be changed", () => {
  const guest = String(new Types.ObjectId()), now = Date.UTC(2027, 0, 1), pass = makePass(id, guest, "नीता", now);
  expect(readPass(pass, id, now)).toEqual({ id: guest, name: "नीता" }); expect(readPass(pass, String(new Types.ObjectId()), now)).toBeNull(); expect(readPass(pass, id, now + 31 * 86_400_000)).toBeNull();
  const parts = pass.split("."), swap = (i: number, x: string) => parts.map((p, n) => (n === i ? x : p)).join(".");
  for (const bad of [undefined, "", "x", swap(1, asha.user!.id), swap(2, Buffer.from("Kavita Joshi").toString("base64url")), swap(3, "zzzzzz"), swap(4, "a".repeat(43))]) expect(readPass(bad, id, now)).toBeNull();
});
test("management plans one for a teacher, who is told and can start it, and nobody else can", async () => {
  expect(await by(pooja, () => saveMeeting({ title: "Parents", teacherId: asha.user!.id }))).toMatchObject({ ok: false });
  const made = await good(by(pooja, () => saveMeeting({ title: "Parents", teacherId: ravi.user!.id, at: "2099-01-03T17:00" }))), m = (await Meeting.findOne({ code: made.code }).lean<MeetingDoc>())!, mid = String(m._id);
  expect(pushes).toMatchObject([{ to: [ravi.user!.id], title: "You have a meeting to run" }]); expect(pushes[0]!.body).toMatch(/^Parents, Sat, 3 Jan, 5:00/i);
  await good(by(pooja, () => saveMeeting({ id: mid, title: "Parents, evening", teacherId: ravi.user!.id, at: "2099-01-03T17:00" }))); expect(pushes).toHaveLength(1);
  expect(await by(kavita, () => startMeeting({ id: mid }))).toMatchObject({ ok: false }); await good(by(ravi, () => startMeeting({ id: mid })));
  const names = async (b: Browser) => (await by(b, () => listMeetings(b.user!))).map((x) => [x.title, x.mine]);
  expect(await names(pooja)).toEqual([["Parents, evening", true], ["Free demo", false]]); expect(await names(ravi)).toEqual([["Parents, evening", true]]); expect(await names(kavita)).toEqual([["Free demo", true]]);
  expect(await by(asha, () => saveMeeting({ title: "By a student" }))).toMatchObject({ ok: false }); expect(await by(kavita, () => saveMeeting({ title: "Too late", at: "2020-01-01T10:00" }))).toMatchObject({ ok: false, message: "That time has passed already." });
});
test("a deleted meeting ends at once and its link opens nothing", async () => {
  const neeta = browser(); await good(by(kavita, () => startMeeting({ id }))); await good(by(neeta, () => joinMeeting({ code, name: "Neeta" })));
  await good(by(kavita, () => deleteMeeting({ id }))); expect((await session()).status).toBe("ended"); expect(await by(neeta, () => joinMeeting({ code, name: "Neeta" }))).toMatchObject({ ok: false }); expect(await by(kavita, () => startMeeting({ id }))).toMatchObject({ ok: false });
});
test("a meeting everybody has left ends by itself, like a class", async () => {
  await good(by(kavita, () => startMeeting({ id }))); await LiveSession.updateOne({ batch: id }, { $set: { emptyAt: new Date(Date.now() - 1000) } }); await endEmpty();
  expect(await session()).toMatchObject({ status: "ended", endReason: "empty" }); expect(await Register.countDocuments()).toBe(0);
});
test("a name is needed, and a rude one is refused", async () => {
  for (const name of ["", " ", "7", "🙂"]) expect(await by(browser(), () => joinMeeting({ code, name })), name).toMatchObject({ ok: false });
  expect(await by(browser(), () => joinMeeting({ code, name: "chutiya" }))).toMatchObject({ ok: false }); expect(await by(browser(), () => joinMeeting({ code: "abc-defg-hjk", name: "Neeta" }))).toMatchObject({ ok: false, message: "This meeting is no longer there. Ask for a new link." });
});
test("meetings go with the account of whoever runs them, and one that was planned for a teacher stays with that teacher", async () => {
  await good(by(pooja, () => saveMeeting({ title: "For Ravi", teacherId: ravi.user!.id }))); await good(by(pooja, () => saveMeeting({ title: "My own", teacherId: pooja.user!.id })));
  await eraseStudent(pooja.user!.id, kavita.user!.id);
  const left = await Meeting.find().sort({ title: 1 }).lean<MeetingDoc[]>(); expect(left.map((m) => [m.title, String(m.by)])).toEqual([["For Ravi", ravi.user!.id], ["Free demo", kavita.user!.id]]);
});
