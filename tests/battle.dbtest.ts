import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { testsKey } from "@/lib/checks";
import { Battle, Block, DataLab, Design, Member, Online, RateLimit, Solve, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { answerChallenge, battleDataWork, battleDesign, battleSubmit, challenge, challengeAll, giveUp, showInBattles } from "@/server/actions/battle";
import { battleView, here, lobby } from "@/server/battle";
import { battleMenu } from "@/server/battle-menu";
import { problemOf } from "@/server/logic";
import { checkCount, findTask } from "@/server/data-lab";
import { worthOf } from "@/lib/design/compare";
import { taskOf } from "@/lib/design/tasks";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/session", () => { class AuthError extends Error {} return { AuthError, isStaff: () => false, requireUser: async (...roles: Role[]) => { if (!roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } }; });
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
let asha: ReadyUser, ravi: ReadyUser, zoya: ReadyUser, teacher: ReadyUser, fellow: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { [asha, ravi, zoya, teacher, fellow] = await Promise.all([make("tester", "Asha"), make("tester", "Ravi"), make("tester", "Zoya"), make("teacher", "Meera"), make("fellowship", "Faiz")]); await Promise.all([asha, ravi, zoya, fellow].map(here)); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const start = async () => {
  const r = await as(asha, () => challenge({ id: ravi.id, size: 0 })); if (!r.ok) throw new Error(r.message);
  const yes = await as(ravi, () => answerChallenge({ id: r.data!.id, yes: true })); if (!yes.ok) throw new Error(yes.message);
  await Battle.updateOne({ _id: r.data!.id }, { $set: { startsAt: new Date(Date.now() - 5000) } });
  return r.data!.id;
};
const send = async (u: ReadyUser, id: string, at: number, right = true) => {
  const b = (await Battle.findById(id).lean())!, p = problemOf(b.items[at]!)!;
  return as(u, () => battleSubmit({ id, at, lang: "python", code: "print(1)", key: testsKey(p.tests), results: p.tests.map((t) => ({ out: right ? t.output : "no", err: "", ended: "ok" as const })) }));
};

test("someone online is asked, says yes, and both get the same questions", async () => {
  const seen = await lobby(asha); expect(seen.online.map((p) => p.name)).toEqual(expect.arrayContaining(["Ravi", "Zoya"])); expect(seen.online.some((p) => p.id === fellow.id || p.id === asha.id)).toBe(false);
  const id = await start(), [a, r] = await Promise.all([battleView(asha, id), battleView(ravi, id)]);
  if (!a || a === "same" || !r || r === "same") throw new Error("no battle");
  expect(a.items).toHaveLength(3); expect(a.items).toEqual(r.items); expect(a.rival.name).toBe("Ravi"); expect(await battleView(asha, id, a.v)).toBe("same");
  expect(await battleView(zoya, id)).toBeNull();
});
test("the first to solve everything wins, and it counts in Practice", async () => {
  const id = await start();
  await send(asha, id, 0, false); expect((await send(ravi, id, 0)).ok).toBe(true);
  for (const i of [0, 1, 2]) expect((await send(asha, id, i)).ok).toBe(true);
  const [a, r] = await Promise.all([battleView(asha, id), battleView(ravi, id)]);
  expect(a).toMatchObject({ state: "over", result: "won" }); expect(r).toMatchObject({ state: "over", result: "lost" });
  expect(await Solve.countDocuments({ user: asha.id, solvedAt: { $ne: null } })).toBe(3);
  expect(await send(ravi, id, 1)).toMatchObject({ ok: false });
});
test("a hidden answer never travels, and outsiders can't send anything", async () => {
  const id = await start(), r = await send(asha, id, 0, false);
  if (!r.ok) throw new Error(r.message);
  for (const row of r.data!.rows.filter((x) => x.hidden)) expect([row.expected, row.input]).toEqual(["", ""]);
  expect(await send(zoya, id, 0)).toMatchObject({ ok: false });
  expect(await as(zoya, () => giveUp({ id }))).toMatchObject({ ok: true }); expect(await battleView(asha, id)).toMatchObject({ state: "on" });
});
test("giving up hands it to the other one, and time ends it by itself", async () => {
  const id = await start(); await as(asha, () => giveUp({ id })); expect(await battleView(asha, id)).toMatchObject({ result: "lost", quit: "me" });
  const two = await start(); await send(ravi, two, 0); await Battle.updateOne({ _id: two }, { $set: { endsAt: new Date(Date.now() - 60_000) } });
  expect(await battleView(ravi, two)).toMatchObject({ state: "over", result: "won" });
});
test("blocked, hidden, offline, teachers and the other group can't be asked", async () => {
  const ask = (id: string) => as(asha, () => challenge({ id, size: 0 }));
  expect(await ask(fellow.id)).toMatchObject({ ok: false }); expect(await ask(teacher.id)).toMatchObject({ ok: false }); expect(await ask(asha.id)).toMatchObject({ ok: false });
  await as(zoya, () => showInBattles({ on: false })); expect(await ask(zoya.id)).toMatchObject({ ok: false }); expect((await lobby(asha)).online.some((p) => p.id === zoya.id)).toBe(false);
  await Block.create({ _id: `${ravi.id}:${asha.id}`, by: ravi.id, who: asha.id } as object); expect(await ask(ravi.id)).toMatchObject({ ok: false, message: "Ravi can't battle right now." });
  await Member.updateOne({ _id: zoya.id }, { $set: { noBattles: false } }); await Online.deleteOne({ _id: zoya.id }); expect(await ask(zoya.id)).toMatchObject({ ok: false });
  expect(await as(teacher, () => challenge({ id: zoya.id, size: 0 }))).toMatchObject({ ok: false });
});
test("two yeses start one battle, and an old challenge can't be accepted", async () => {
  const r = await as(asha, () => challenge({ id: ravi.id, size: 0 })), id = r.ok ? r.data!.id : ""; me = ravi;
  const both = await Promise.all([answerChallenge({ id, yes: true }), answerChallenge({ id, yes: true })]); expect(both.filter((x) => x.ok)).toHaveLength(1);
  await as(asha, () => giveUp({ id }));
  const again = await as(asha, () => challenge({ id: ravi.id, size: 0 })), late = again.ok ? again.data!.id : ""; await Battle.updateOne({ _id: late }, { $set: { askUntil: new Date(Date.now() - 1) } });
  expect(await as(ravi, () => answerChallenge({ id: late, yes: true }))).toMatchObject({ ok: false });
});

test("what was chosen is named before the yes, and the questions come from it", async () => {
  const menu = await battleMenu(asha.id), t = menu.logic[2]!, accept = async (id: string) => { const y = await as(ravi, () => answerChallenge({ id, yes: true })); if (!y.ok) throw new Error(y.message); const items = (await Battle.findById(id).lean())!.items; await as(asha, () => giveUp({ id })); return items; };
  const a = await as(asha, () => challenge({ id: ravi.id, size: 1, topic: t.id })); if (!a.ok) throw new Error(a.message);
  expect((await here(ravi))[0]!.about).toEqual({ name: t.name, one: false }); expect((await lobby(asha)).sent!.about).toEqual({ name: t.name, one: false });
  const many = await accept(a.data!.id); expect(many).toHaveLength(5); expect(many.every((id) => t.items.some((x) => x.id === id))).toBe(true);
  for (const kind of ["logic", "design", "data"] as const) {
    await RateLimit.deleteMany({}); const g = menu[kind][0]!, x = g.items[0]!, b = await as(asha, () => challenge({ id: ravi.id, kind, size: 0, topic: g.id, item: x.id })); if (!b.ok) throw new Error(b.message);
    expect((await here(ravi))[0]).toMatchObject({ about: { name: x.title, one: true }, count: 1 }); expect(await accept(b.data!.id)).toEqual([x.id]);
  }
});
test("only what is on this person's own menu can be chosen", async () => {
  const menu = await battleMenu(asha.id), say = (over: object) => as(asha, () => challengeAll({ size: 0, ...over }));
  expect(menu.data.map((t) => t.id)).toEqual(["sql-1", "python-1"]); expect(menu.design.some((t) => t.id === "html")).toBe(false);
  for (const bad of [{ topic: "nope" }, { topic: "s0", item: menu.logic[1]!.items[0]!.id }, { kind: "data", topic: "sql-3" }]) expect(await say(bad)).toMatchObject({ ok: false });
  expect(await say({ topic: "s0" })).toMatchObject({ ok: true }); expect((await here(ravi)).find((x) => x.who.id === asha.id)).toMatchObject({ open: true, about: { name: menu.logic[0]!.name } }); await Battle.deleteMany({ a: asha.id });
});
const begin = async (kind: "design" | "data") => {
  const r = await as(asha, () => challenge({ id: ravi.id, kind, size: 0 })); if (!r.ok) throw new Error(r.message);
  expect((await here(ravi))[0]).toMatchObject({ kind, open: false });
  const yes = await as(ravi, () => answerChallenge({ id: r.data!.id, yes: true })); if (!yes.ok) throw new Error(yes.message);
  await Battle.updateOne({ _id: r.data!.id }, { $set: { startsAt: new Date(Date.now() - 5000) } });
  return { id: r.data!.id, items: (await Battle.findById(r.data!.id).lean())!.items };
};
test("a design battle is won by the first page that matches, and it counts in Design practice", async () => {
  const { id, items } = await begin("design"), t = taskOf(items[0]!)!, parts = Object.entries(worthOf(t.group)).map(([part, got]) => ({ part: part as "place", got })), page = { id, at: 0, html: t.html, css: t.css, found: [] };
  expect(items).toHaveLength(1);
  // Full marks claimed without the rules or the words are cut down here.
  const poor = await as(asha, () => battleDesign({ ...page, html: "<p>x</p>", css: "p{}", parts })); expect(poor).toMatchObject({ ok: true, data: { solved: false } });
  expect(await Design.countDocuments({ user: asha.id })).toBe(0);
  expect(await as(ravi, () => battleDataWork({ id, at: 0, code: "select 1", checks: [true] }))).toMatchObject({ ok: false });
  expect(await as(ravi, () => battleDesign({ ...page, parts }))).toMatchObject({ ok: true, data: { solved: true, battle: { state: "over", result: "won", kind: "design" } } });
  expect(await Design.countDocuments({ user: ravi.id, solvedAt: { $ne: null } })).toBe(1);
});
test("a data battle is SQL first, then Python, and fewer checks than the question has never solve it", async () => {
  const { id, items } = await begin("data"); expect(items.map((x) => findTask(x)!.track)).toEqual(["sql", "sql", "python"]);
  const code = "-- my answer\nselect 42", all = (at: number) => Array.from({ length: checkCount(findTask(items[at]!)!.task) }, () => true);
  expect(await as(asha, () => battleDataWork({ id, at: 0, code: findTask(items[0]!)!.task.starter, checks: all(0) }))).toMatchObject({ ok: false });
  expect(await as(asha, () => battleDataWork({ id, at: 0, code, checks: [true] }))).toMatchObject({ ok: true, data: { solved: checkCount(findTask(items[0]!)!.task) === 1 } });
  for (const at of [0, 1, 2]) expect(await as(asha, () => battleDataWork({ id, at, code, checks: all(at) }))).toMatchObject({ ok: true, data: { solved: true } });
  expect(await battleView(asha, id)).toMatchObject({ state: "over", result: "won" }); expect(await DataLab.countDocuments({ user: asha.id, solvedAt: { $ne: null } })).toBe(3);
});
test("a challenge to everyone reaches everyone in the group, and only the first yes gets it", async () => {
  const r = await as(asha, () => challengeAll({ kind: "data", size: 1 })); if (!r.ok) throw new Error(r.message);
  const id = r.data!.id;
  expect((await here(ravi)).map((a) => a.id)).toContain(id); expect((await here(zoya)).find((a) => a.id === id)).toMatchObject({ open: true, count: 5, who: { name: "Asha" } });
  expect(await here(asha)).toEqual([]); expect((await here(fellow)).some((a) => a.id === id)).toBe(false); expect(await as(fellow, () => answerChallenge({ id, yes: true }))).toMatchObject({ ok: false });
  expect((await lobby(asha)).sent).toMatchObject({ open: true });
  // One person's no leaves it open for the others.
  await as(ravi, () => answerChallenge({ id, yes: false })); expect((await here(zoya)).some((a) => a.id === id)).toBe(true);
  const both = await Promise.all([ravi, zoya].map((u) => { me = u; return answerChallenge({ id, yes: true }); }));
  expect(both.filter((x) => x.ok)).toHaveLength(1); expect((await here(ravi)).some((a) => a.id === id)).toBe(false); expect((await Battle.findById(id).lean())!.items).toHaveLength(5);
});
