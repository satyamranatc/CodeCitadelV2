import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Certificate, User } from "@/lib/models";
import { PATHS } from "@/lib/path";
import { levelKey, mixed, testOf } from "@/lib/path/rules";
import type { ReadyUser } from "@/lib/session";
import type { CertificateDoc, Role } from "@/lib/types";
import { finishTest } from "@/server/actions/path";
import { certificateKey, certificateState } from "@/server/certificates";
import { Journey, journeyId } from "@/server/path";
import { POST } from "@/app/api/certificates/[course]/route";
import Verify from "@/app/(public)/verify/page";
import { GET } from "@/app/api/certificates/[course]/preview/route";

let me: ReadyUser | null;
// Without a request around it, React's cache would remember the first answer for the whole file.
vi.mock("react", async (real) => ({ ...(await real<typeof import("react")>()), cache: <T,>(f: T) => f }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/form", () => ({ default: "form" }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
const drawn = vi.hoisted(() => [] as string[]);
vi.mock("next/og", () => ({ ImageResponse: class { constructor(el: { props: { src: string } }) { drawn.push(Buffer.from(el.props.src.split(",")[1]!, "base64").toString()); } arrayBuffer() { return Promise.resolve(new ArrayBuffer(8)); } } }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {} class ForbiddenError extends AuthError {}
  const requireUser = async (...roles: Role[]) => { if (!me) throw new AuthError("Sign in."); if (roles.length && !roles.includes(me.role) && !(me.role === "tester" && roles.includes("student"))) throw new ForbiddenError("Not allowed."); return me; };
  return { AuthError, ForbiddenError, isStaff: (u: ReadyUser) => u.role !== "student", requireUser, requirePollingUser: requireUser };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const make = async (name: string, role: Role = "student") => { const u = await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const p = PATHS[0]!, all = Object.fromEntries(p.levels.map((_, i) => [levelKey(i), 1])), day = new Date("2026-12-01T08:00:00Z");
const finish = (u: ReadyUser, done: Record<string, number> = all) => Journey.create({ _id: journeyId(u.id, p.id), done, tries: {}, at: day, finishedAt: Object.keys(done).length === p.levels.length ? day : undefined } as object);
const ask = (course: string = p.id, headers: Record<string, string> = {}) => POST(new Request("http://localhost/x", { method: "POST", headers }), { params: Promise.resolve({ course }) });
const look = () => GET(new Request("http://localhost/x"), { params: Promise.resolve({ course: p.id }) });
let asha: ReadyUser, ravi: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { await Promise.all([Certificate.deleteMany({}), Journey.deleteMany({})]); [asha, ravi] = await Promise.all([make("Asha Verma"), make("Ravi Sharma")]); drawn.length = 0; });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("only a signed in learner can ask, from our own site, for a course that exists", async () => {
  await finish(asha); me = null; expect((await ask()).status).toBe(401); expect((await look()).status).toBe(401);
  me = asha; expect((await ask(p.id, { "sec-fetch-site": "cross-site" })).status).toBe(403); expect((await ask("nothing")).status).toBe(400);
  me = await make("Tara Teacher", "teacher"); await finish(me); expect((await ask()).status).toBe(403); expect(await certificateState(me, p)).toMatchObject({ mine: false, earned: false, name: null });
  expect(await Certificate.countDocuments()).toBe(0);
});
test("nothing is given or written down before every level is passed", async () => {
  me = asha; expect((await ask()).status).toBe(400);
  const { [levelKey(0)]: _, ...rest } = all; await finish(asha, rest); const r = await ask(); expect(r.status).toBe(400); expect(r.headers.get("content-type")).toContain("json");
  expect(await Certificate.countDocuments()).toBe(0); expect(await certificateState(asha, p)).toMatchObject({ earned: false, name: null, number: null, check: null });
});
test("somebody else's finished course gives you nothing, and yours is only ever yours", async () => {
  await finish(asha); me = asha; expect((await ask()).status).toBe(200);
  me = ravi; expect((await ask()).status).toBe(400); expect(await certificateState(ravi, p)).toMatchObject({ earned: false, number: null });
  await finish(ravi); expect((await ask()).status).toBe(200); const rows = await Certificate.find().lean<CertificateDoc[]>(); expect(rows.map((c) => c.studentName).sort()).toEqual(["Asha Verma", "Ravi Sharma"]); expect(new Set(rows.map((c) => c.certificateId)).size).toBe(2);
});
test("two downloads at once are one certificate, and it stays the same afterwards", async () => {
  await finish(asha); me = asha; const both = await Promise.all([ask(), ask(), ask()]); expect(both.map((r) => r.status)).toEqual([200, 200, 200]);
  const [r] = both; expect(r!.headers.get("content-type")).toBe("application/pdf"); expect(r!.headers.get("cache-control")).toContain("no-store"); expect(r!.headers.get("content-disposition")).toContain(`${p.name} certificate, Asha Verma.pdf`);
  const c = await Certificate.findById(certificateKey(asha.id, p.id)).lean<CertificateDoc>(); expect(c!.certificateId).toMatch(/^CC-\d{4}-[A-F\d]{8}$/); expect(c).toMatchObject({ studentName: "Asha Verma", courseName: p.name, status: "valid", instituteName: "CodeCitadel", grade: "", issueDate: day });
  me = { ...asha, name: "Someone Else" }; const again = Buffer.from(await (await ask()).arrayBuffer()).toString("latin1"); expect(again).toContain("Asha Verma"); expect(again).not.toContain("Someone Else"); expect(await Certificate.countDocuments()).toBe(1);
});
test("a withdrawn certificate can't be downloaded, and a name that can't be printed is said so", async () => {
  await finish(asha); me = asha; await ask(); await Certificate.updateOne({ _id: certificateKey(asha.id, p.id) }, { status: "revoked" }); expect((await ask()).status).toBe(400); expect(await certificateState(asha, p)).toMatchObject({ revoked: true });
  const other = await make("तन्वी वर्मा"); await finish(other); me = other; const r = await ask(); expect(r.status).toBe(400); expect((await r.json()).message).toContain("English letters"); expect(await Certificate.countDocuments()).toBe(1);
});
test("the preview draws the name only once the course is finished", async () => {
  me = asha; await look(); me = ravi; await look(); expect(drawn[0]).toBe(drawn[1]); // the same picture for everybody
  await finish(asha); me = asha; const r = await look(); expect(r.headers.get("cache-control")).toContain("no-store"); expect(drawn[2]).not.toBe(drawn[0]); expect(await Certificate.countDocuments()).toBe(0);
});
test("the day of the last test is kept, and a test taken again doesn't move it", async () => {
  me = asha; const last = p.levels.length - 1, key = levelKey(last), before = Object.fromEntries(Object.entries(all).filter(([k]) => k !== key));
  await Journey.create({ _id: journeyId(asha.id, p.id), done: before, tries: {}, at: day } as object);
  const take = async (round: number) => { const seed = `${key}:${round}`; return finishTest({ path: p.id, key, round, answers: testOf(p.levels[last]!, seed).map((c) => mixed(c, seed).right) }); };
  expect(await take(0)).toMatchObject({ ok: true, data: { passed: true, next: null } }); const first = (await Journey.findById(journeyId(asha.id, p.id)).lean())!.finishedAt!; expect(+first).toBeGreaterThan(+day);
  await take(1); expect((await Journey.findById(journeyId(asha.id, p.id)).lean())!.finishedAt).toEqual(first); expect(await certificateState(asha, p)).toMatchObject({ earned: true, name: "Asha Verma" });
});
test("the code on a fresh certificate opens the verify page with a genuine result at once, until it is withdrawn", async () => {
  await finish(asha); me = asha; const pdf = Buffer.from(await (await ask()).arrayBuffer()).toString("latin1"), link = new URL(/\/URI \(([^)]+)\)/.exec(pdf)![1]!);
  me = null; const page = async () => JSON.stringify(await Verify({ searchParams: Promise.resolve({ id: link.searchParams.get("id")! }), params: Promise.resolve({}) } as never)); // nobody has to be signed in
  expect(link.pathname).toBe("/verify"); const seen = await page(); for (const w of ["This certificate is genuine", "Issued by CodeCitadel.", "Asha Verma", p.name]) expect(seen).toContain(w);
  await Certificate.updateMany({}, { status: "revoked" }); expect(await page()).toContain("This certificate was revoked");
});
test("a failed level test names the chapter to read again and not the answer, and has five tries a day", async () => {
  me = asha; const key = levelKey(0), level = p.levels[0]!, chapters = Object.fromEntries(level.chapters.map((c) => [c.slug, 1])), last = level.chapters.at(-1)!.slug;
  await Journey.create({ _id: journeyId(asha.id, p.id), done: chapters, tries: {}, at: day } as object);
  const take = (k: string, round: number, right: boolean) => { const seed = `${k}:${round}`, part = k === key ? level : level.chapters.find((c) => c.slug === k)!; return finishTest({ path: p.id, key: k, round, answers: testOf(part, seed).map((c) => (right ? mixed(c, seed).right : -1)) }); };
  for (let round = 0; round < 5; round++) {
    const r = await take(key, round, false); expect(r).toMatchObject({ ok: true, data: { passed: false } }); if (!r.ok) return;
    for (const row of r.data!.rows) { expect(row).toMatchObject({ ok: false, right: null, why: null }); expect(level.chapters.map((c) => c.slug)).toContain(row.read!.key); }
  }
  expect(await take(key, 5, true)).toMatchObject({ ok: false, message: expect.stringContaining("tomorrow") });
  // A chapter's own test is there to learn from, so it explains and has no limit.
  const c = await take(last, 0, false); expect(c).toMatchObject({ ok: true }); if (c.ok) for (const row of c.data!.rows) { expect(row.right).toBeTruthy(); expect(row.why).toBeTruthy(); }
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 86_400_000 });
  try { const r = await take(key, 5, true); expect(r).toMatchObject({ ok: true, data: { passed: true } }); if (r.ok) for (const row of r.data!.rows) expect(row.why).toBeTruthy(); } finally { vi.useRealTimers(); }
});
