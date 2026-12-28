import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import { AETHRIA } from "@/lib/aethria";
import { Attempt, Exam, StaffInvite, User } from "@/lib/models";
import type { SessionUser } from "@/lib/session";
import type { Role, StaffInviteDoc, UserDoc } from "@/lib/types";
import { acceptStaffInvite, emailStaffInvite, inviteStaff, withdrawStaffInvite } from "@/server/actions/staff-invite";
import { openInvites, readInvite, waitingInvite } from "@/server/staff-invite";

let me: SessionUser | null, verified = true, mails: { to: string[]; subject: string; html: string }[] = [], pushes: { to: string[]; title: string; body: string }[] = [], mailDown = false;
vi.hoisted(() => { process.env.APP_BASE_URL = "https://site.example"; });
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/server/push", () => ({ push: (to: unknown[], p: { title: string; body: string }) => void pushes.push({ to: to.map(String), title: p.title, body: p.body }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return {
    AuthError, ForbiddenError: class extends AuthError {}, whoIsThis: async () => (me ? { state: "ok", user: me, verified } : { state: "anonymous" }),
    requireUser: async (...roles: Role[]) => { if (!me?.role || (roles.length && !roles.includes(me.role))) throw new AuthError("Not allowed."); return me; },
  };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const make = async (role: Role | null, email = `${new Types.ObjectId()}@example.com`, more: object = {}) => {
  const isApproved = role !== null, u = (await User.create({ name: role ?? email.split("@")[0], email, role, isApproved, ...more } as object)) as unknown as UserDoc;
  return { id: String(u._id), name: u.name, email, role, approved: u.isApproved } as SessionUser;
};
const as = <T>(u: SessionUser | null, f: () => Promise<T>) => { me = u; return f(); };
const invite = async (input: object = {}) => { const r = await as(admin, () => inviteStaff({ role: "teacher", ...input })); if (!r.ok) throw new Error(r.message); const i = r.data!; return { ...i, code: i.url.split("/invite/")[1]! }; };
const accept = (u: SessionUser | null, code: string) => as(u, () => acceptStaffInvite({ code }));
const now = async (u: SessionUser) => (await User.findById(u.id).lean<UserDoc>())!;
let admin: SessionUser, fresh: SessionUser, asha: SessionUser, teacher: SessionUser, manager: SessionUser;
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); await User.init(); verified = true; mails = []; pushes = []; mailDown = false;
  vi.stubEnv("AUTH0_SECRET", "only for this test"); vi.stubEnv("RESEND_API_KEY", "test");
  vi.stubGlobal("fetch", async (_: string, init: { body: string }) => { if (mailDown) return new Response("no", { status: 500 }); const b = JSON.parse(init.body); mails.push({ ...b, to: [b.to].flat() }); return Response.json({ id: "1" }); });
  [admin, fresh, asha, teacher, manager] = await Promise.all([make("admin", ARCHITECT_EMAIL), make(null, "neha@example.com"), make("student"), make("teacher"), make("management")]);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("only The Architect invites, emails and takes back", async () => {
  const i = await invite({ email: "neha@example.com" });
  for (const u of [fresh, asha, teacher, manager, null]) for (const f of [() => inviteStaff({ role: "management" }), () => emailStaffInvite({ id: i.id }), () => withdrawStaffInvite({ id: i.id })]) expect((await as(u, f as () => Promise<{ ok: boolean }>)).ok).toBe(false);
  expect(await StaffInvite.countDocuments()).toBe(1); expect(mails).toEqual([]);
  for (const role of ["admin", "student", "", undefined]) expect((await as(admin, () => inviteStaff({ role }))).ok).toBe(false);
});
test("a link lets one person in, once, with the role it was made for", async () => {
  const i = await invite({ role: "management", name: "Neha Rao", email: "neha@example.com" }); expect(i.url).toMatch(/^https:\/\/site\.example\/invite\/[a-f\d]{24}[\w-]{22}$/);
  expect(await accept(fresh, i.code)).toMatchObject({ ok: true });
  expect(await now(fresh)).toMatchObject({ role: "management", isApproved: true, name: "Neha Rao", addedAsTeacher: expect.any(Date) });
  expect(await accept(asha, i.code)).toMatchObject({ ok: false }); expect((await now(asha)).role).toBe("student");
  expect(pushes).toEqual([{ to: [admin.id], title: "Neha Rao accepted your invite", body: "Management now, signed in as neha@example.com" }]); expect(await openInvites()).toEqual([]);
});
test("a name on a link that anybody may use isn't given to whoever came", async () => {
  const i = await invite({ name: "Neha Rao" }); expect(await accept(fresh, i.code)).toMatchObject({ ok: true }); expect(await now(fresh)).toMatchObject({ role: "teacher", name: "neha" });
});
test("two who press at the same moment: one gets it", async () => {
  const i = await invite(), [a, b] = await Promise.all([make(null), make(null)]); me = a;
  const { claim } = await import("@/server/staff-invite"), won = await Promise.all([claim(i.id, a.id), claim(i.id, b.id)]);
  expect(won.filter(Boolean)).toHaveLength(1);
});
test("a learner who accepts becomes a teacher, without what the old role allowed", async () => {
  await User.updateOne({ _id: asha.id }, { $set: { permissions: ["users:manage"] } }); const i = await invite();
  expect(await accept(asha, i.code)).toMatchObject({ ok: true }); const u = await now(asha); expect(u).toMatchObject({ role: "teacher", name: "student" }); expect(u.permissions ?? []).toEqual([]);
});
test("an invite with an email opens only for its owner, and only once the address is confirmed", async () => {
  const i = await invite({ email: " Neha@Example.com " }); expect(i.email).toBe("neha@example.com");
  const r = await accept(asha, i.code); expect(r.ok).toBe(false); expect(r.message).not.toContain("neha@");
  verified = false; expect((await accept(fresh, i.code)).message).toContain("Confirm your email"); expect((await now(fresh)).role).toBeNull();
  verified = true; expect(await accept(null, i.code)).toMatchObject({ ok: false }); expect(await accept(fresh, i.code)).toMatchObject({ ok: true });
});
test("a link that ended, was taken back or was changed opens nothing", async () => {
  const old = await invite(); await StaffInvite.updateOne({ _id: old.id }, { $set: { endsAt: new Date(Date.now() - 1000) } }); expect((await accept(fresh, old.code)).ok).toBe(false);
  const back = await invite(); expect(await as(admin, () => withdrawStaffInvite({ id: back.id }))).toMatchObject({ ok: true }); expect((await accept(fresh, back.code)).ok).toBe(false);
  const good = await invite(), end = good.code.at(-1) === "A" ? "Q" : "A";
  for (const code of [good.code.slice(0, -1) + end, good.id, good.id + "A".repeat(22), "", "hello", String(new Types.ObjectId()) + good.code.slice(24)]) { expect(await readInvite(code)).toBeNull(); expect((await accept(fresh, code)).ok).toBe(false); }
  for (const code of [undefined, 5, { $ne: "" }]) expect((await as(fresh, () => acceptStaffInvite({ code }))).ok).toBe(false);
  // Another server secret makes other links: nothing in the database is enough to write one.
  vi.stubEnv("AUTH0_SECRET", "another one"); expect(await readInvite(good.code)).toBeNull(); expect((await now(fresh)).role).toBeNull();
  expect(JSON.stringify(await StaffInvite.find().lean())).not.toContain(good.code.slice(24));
});
test("without the server's secret no link is made", async () => {
  vi.stubEnv("AUTH0_SECRET", ""); expect(await as(admin, () => inviteStaff({ role: "teacher" }))).toMatchObject({ ok: false });
});
test("access that was taken away doesn't come back with a link, and nobody accepts in the middle of an exam", async () => {
  const paused = await make("teacher", "paused@example.com", { isApproved: false }), i = await invite({ role: "management" });
  expect((await accept(paused, i.code)).message).toContain("ask the office"); expect(await now(paused)).toMatchObject({ role: "teacher", isApproved: false });
  expect((await as(admin, () => inviteStaff({ role: "management", email: "paused@example.com" }))).message).toContain("Approve it in the list");
  const exam = await Exam.collection.insertOne({ title: "Loops", duration: 60, kind: "exam" }); await Attempt.collection.insertOne({ examId: exam.insertedId, studentId: new Types.ObjectId(asha.id), status: "in-progress", startedAt: new Date() });
  expect((await accept(asha, i.code)).message).toContain("Finish your exam"); expect(await accept(fresh, i.code)).toMatchObject({ ok: true });
});
test("it isn't made for an address that has no use for it, and a new one ends the one before", async () => {
  for (const [email, words] of [[ARCHITECT_EMAIL, "Architect"], [AETHRIA.email, "Aethria"], [teacher.email, "already here as a teacher"], ["neha@", "full email"]]) { const r = await as(admin, () => inviteStaff({ role: "teacher", email })); expect(r.ok).toBe(false); expect(r.message).toContain(words); }
  expect(await as(admin, () => inviteStaff({ role: "management", email: teacher.email }))).toMatchObject({ ok: true });
  const first = await invite({ email: "neha@example.com" }), second = await invite({ email: "neha@example.com", role: "management" }), open = await invite();
  expect((await accept(fresh, first.code)).ok).toBe(false); expect((await openInvites()).map((i) => i.id)).toEqual([open.id, second.id, expect.any(String)]);
});
test("somebody new who signs in without the link is brought to it by their address", async () => {
  expect(await waitingInvite("neha@example.com")).toBeNull(); await invite(); expect(await waitingInvite("neha@example.com")).toBeNull();
  const i = await invite({ email: "neha@example.com" }); expect(await waitingInvite("Neha@example.com")).toBe(`/invite/${i.code}`); expect(await waitingInvite("")).toBeNull();
  await accept(fresh, i.code); expect(await waitingInvite("neha@example.com")).toBeNull();
});
test("the email carries the link, goes only to the address of the invite, and says so when it didn't go out", async () => {
  const open = await invite(), i = await invite({ email: "neha@example.com", role: "management" });
  expect((await as(admin, () => emailStaffInvite({ id: open.id }))).message).toContain("no email address");
  expect(await as(admin, () => emailStaffInvite({ id: i.id }))).toEqual({ ok: true, message: "Invite sent to neha@example.com" });
  expect(mails).toHaveLength(1); expect(mails[0]!.to).toEqual(["neha@example.com"]); expect(mails[0]!.html).toContain(i.url); expect(mails[0]!.html).toContain("help run CodeCitadel");
  mailDown = true; expect((await as(admin, () => emailStaffInvite({ id: i.id }))).ok).toBe(false);
  mailDown = false; await accept(fresh, i.code); expect((await as(admin, () => emailStaffInvite({ id: i.id }))).ok).toBe(false); expect(mails).toHaveLength(1);
  expect((await as(admin, () => withdrawStaffInvite({ id: i.id }))).message).toContain("used this invite already"); expect((await StaffInvite.findById(i.id).lean<StaffInviteDoc>())?.usedBy).toEqual(new Types.ObjectId(fresh.id));
});
