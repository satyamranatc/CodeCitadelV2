"use server";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { ASK_SECONDS, COUNTDOWN_SECONDS, GRACE_MS, KIND_IDS, KINDS, ONLINE_MS, type BattleKind, type BattleView } from "@/lib/battle";
import { forStudent, gradeRows, testsKey, type CheckRow } from "@/lib/checks";
import { LOGIC_LANGS } from "@/lib/logic";
import { Battle, Member, Online, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BattleDoc, Role, UserDoc } from "@/lib/types";
import { PARTS, type Part } from "@/lib/design/compare";
import { taskOf } from "@/lib/design/tasks";
import { battleView, BATTLERS, itemOf, liveBattle, settle } from "../battle";
import { chosen, pickFrom } from "../battle-menu";
import { apartFrom, inExam } from "../community";
import { dataLabRows, findTask, keepData, markData, pickData } from "../data-lab";
import { designsOf, keepDesign, markDesign, pickDesigns } from "../design";
import { solvedHomework } from "../homework";
import { pickFor, problemOf, recordSolve, solvesOf } from "../logic";
import { memberOf } from "../once";
import { isLocked, refuseLocked } from "../unlock";

const DAY = 86_400_000, blank = (kind: BattleKind, items: string[]) => items.map((id) => ({ passed: 0, total: itemOf(kind, id)!.total, tries: 0, at: null }));
const what = { kind: z.enum(KIND_IDS).default("logic"), size: z.number().int().min(0).max(1), topic: z.string().max(40).default(""), item: z.string().max(80).default("") };
/** How long, how many, and what about. The name is looked up here, so the other person always reads the real one. */
async function terms(user: string, d: { kind: BattleKind; size: number; topic: string; item: string }) {
  const { count, minutes } = KINDS[d.kind].sizes[d.size]!;
  if (!d.topic) return { count, minutes, about: null };
  const c = await chosen(user, d.kind, d.topic, d.item);
  if (!c) throw new UserError("That isn't open for a battle. Choose something else.");
  return { count: Math.min(count, c.pool.length), minutes, about: { name: c.about, one: c.one, pool: c.pool } };
}
/** The same number for both, and new to both when there are enough. */
async function pick(kind: BattleKind, a: string, b: string, count: number, pool?: string[]) {
  if (pool) {
    const done = async (id: string) => new Set(kind === "design" ? (await designsOf(id)).filter((r) => r.solvedAt).map((r) => r.task) : kind === "data" ? (await dataLabRows(id)).filter((r) => r.solvedAt).map((r) => r.task) : (await solvesOf(id)).filter((r) => r.solvedAt).map((r) => r.problem));
    // A question can leave Practice between the challenge and the yes.
    return pickFrom(pool.filter((id) => itemOf(kind, id)), await Promise.all([done(a), done(b)]), count);
  }
  if (kind === "design") return pickDesigns(...(await Promise.all([designsOf(a), designsOf(b)])), count);
  if (kind === "data") return pickData(...(await Promise.all([dataLabRows(a), dataLabRows(b)])), count);
  return pickFor(...(await Promise.all([solvesOf(a), solvesOf(b)])), count);
}
/** The same doors as the rest of Practice, and a teacher's pause closes this one too. */
async function ready(user: ReadyUser) {
  if (await inExam(user)) throw new UserError("Battles are closed to you until your exam ends.");
  await refuseLocked(user);
  const me = await memberOf(user.id);
  if (me?.removed || me?.paused) throw new UserError("A teacher has paused you in the community, so you can't battle right now.");
}

/** Asks someone who is online. Only one challenge waits at a time. */
export async function challenge(input: unknown) {
  return run(BATTLERS, z.object({ id: zId, ...what }), input, async (d, user) => {
    if (d.id === user.id) throw new UserError("Pick someone else.");
    await Promise.all([rateLimit("battle", user.id, 20, 600), rateLimit("battle-pair", `${user.id}:${d.id}`, 4, 600), ready(user)]);
    const [them, member, seen, apart, mine, theirs] = await Promise.all([User.findById(d.id).select("name role isApproved").lean<UserDoc>(), Member.findById(d.id).select("noBattles removed paused").lean<{ noBattles?: boolean; removed?: boolean; paused?: boolean }>(), Online.findOne({ _id: d.id, at: { $gt: new Date(Date.now() - ONLINE_MS) } }).lean(), apartFrom(user.id), liveBattle(user.id), liveBattle(d.id)]);
    if (mine) throw new UserError("You are already in a battle. Finish that one first.");
    // One answer for every reason, so nobody can find out that they were blocked.
    const role = them?.role as Role | undefined, away = `${them?.name ?? "This person"} can't battle right now.`;
    if (!them || !role || !them.isApproved || !BATTLERS.includes(role) || isLearnerRole(role) !== isLearnerRole(user.role) || !seen || member?.noBattles || member?.removed || member?.paused || apart.includes(d.id)) throw new UserError(away);
    if (theirs) throw new UserError(`${them.name} is in a battle. Try again in a few minutes.`);
    const other = { id: d.id, role, name: them.name } as ReadyUser;
    if ((await inExam(other)) || (await isLocked(other))) throw new UserError(away);
    const t = await terms(user.id, d), now = Date.now();
    await Battle.updateMany({ a: user.id, state: "asked" }, { $set: { state: "no" } });
    const b = await Battle.create({ a: user.id, b: d.id, kind: d.kind, state: "asked", ...t, askUntil: new Date(now + ASK_SECONDS * 1000), goneAt: new Date(now + DAY) } as object) as unknown as BattleDoc;
    return { data: { id: String(b._id) } };
  });
}

/** Asks everyone who is online at once. The first one to say yes plays. */
export async function challengeAll(input: unknown) {
  return run(BATTLERS, z.object(what), input, async (d, user) => {
    await Promise.all([rateLimit("battle-all", user.id, 4, 600), ready(user)]);
    if (await liveBattle(user.id)) throw new UserError("You are already in a battle. Finish that one first.");
    const t = await terms(user.id, d), now = Date.now();
    await Battle.updateMany({ a: user.id, state: "asked" }, { $set: { state: "no" } });
    const b = await Battle.create({ a: user.id, b: null, learner: isLearnerRole(user.role), kind: d.kind, state: "asked", ...t, askUntil: new Date(now + ASK_SECONDS * 1000), goneAt: new Date(now + DAY) } as object) as unknown as BattleDoc;
    return { data: { id: String(b._id) } };
  });
}

/** Says yes or no. A yes picks the questions and starts the clock for both. */
export async function answerChallenge(input: unknown) {
  return run(BATTLERS, z.object({ id: zId, yes: z.boolean() }), input, async (d, user) => {
    // One asked by name, or one asked to everyone in this person's group. Saying no to that second kind closes it for nobody else.
    const open = { state: "asked" as const, askUntil: { $gt: new Date() } }, ask = { _id: d.id, ...open, $or: [{ b: user.id }, { b: null, learner: isLearnerRole(user.role), a: { $ne: user.id } }] };
    if (!d.yes) { await Battle.updateOne({ _id: d.id, b: user.id, ...open }, { $set: { state: "no" } }); return {}; }
    await ready(user);
    const b = await Battle.findOne(ask).lean<BattleDoc>();
    if (!b) throw new UserError("Someone was quicker, or the time ran out. Send a challenge of your own.");
    const from = String(b.a), kind = b.kind ?? "logic", [mine, theirs, items, apart] = await Promise.all([liveBattle(user.id), liveBattle(from), pick(kind, from, user.id, b.count, b.about?.pool), apartFrom(user.id)]);
    if (apart.includes(from)) throw new UserError("That challenge has run out.");
    if (mine) throw new UserError("You are already in a battle. Finish that one first.");
    if (theirs) throw new UserError("They have just started another battle.");
    if (!items.length) throw new UserError("That challenge has run out.");
    const start = Date.now() + COUNTDOWN_SECONDS * 1000, end = start + b.minutes * 60_000;
    // Asked with the same conditions again, so pressing twice starts it once.
    const on = await Battle.findOneAndUpdate(ask, { $set: { state: "on", b: user.id, items, am: blank(kind, items), bm: blank(kind, items), startsAt: new Date(start), endsAt: new Date(end), goneAt: new Date(end + 180 * DAY) }, $inc: { rev: 1 } }).lean();
    if (!on) throw new UserError("Someone was quicker, or the time ran out. Send a challenge of your own.");
    // Any other challenge the two were waiting on is over.
    await Battle.updateMany({ state: "asked", a: { $in: [new Types.ObjectId(user.id), b.a] } }, { $set: { state: "no" } });
    return { data: { id: d.id } };
  });
}
export async function takeBack(input: unknown) {
  return run(BATTLERS, z.object({ id: zId }), input, async (d, user) => { await Battle.updateOne({ _id: d.id, a: user.id, state: "asked" }, { $set: { state: "no" } }); });
}
/** Being seen in Battle, and being asked, is each person's own choice. */
export async function showInBattles(input: unknown) {
  return run(BATTLERS, z.object({ on: z.boolean() }), input, async (d, user) => {
    await Promise.all([Member.updateOne({ _id: user.id }, { $set: { noBattles: !d.on } }, { upsert: true }), ...(d.on ? [] : [Online.deleteOne({ _id: user.id }), Battle.updateMany({ b: user.id, state: "asked" }, { $set: { state: "no" } })])]);
    return { message: d.on ? "Others can challenge you now" : "Nobody can see or challenge you now" };
  });
}

const view = async (user: ReadyUser, id: string) => (await battleView(user, id)) as BattleView;
/** The battle as long as it is open to this person, and the question they are on. */
async function enter(user: ReadyUser, id: string, at: number, kind: BattleKind) {
  const b = await Battle.findOne({ _id: id, state: "on", $or: [{ a: user.id }, { b: user.id }] }).lean<BattleDoc>(), now = Date.now(), item = b?.items[at];
  if (!b || !item || (b.kind ?? "logic") !== kind || !b.startsAt || !b.endsAt || now > +new Date(b.endsAt) + GRACE_MS) throw new UserError("This battle is over.");
  if (now < +new Date(b.startsAt)) throw new UserError("Wait for the start.");
  if (await inExam(user)) throw new UserError("Battles are closed to you until your exam ends.");
  return { b, item, now };
}
/** Puts one try on the board, and ends the battle when it was the last one missing. */
async function score(b: BattleDoc, user: ReadyUser, at: number, now: number, passed: number, solved: boolean) {
  const m = String(b.a) === user.id ? "am" : "bm", spot = `${m}.${at}`;
  // Only a question that isn't solved yet can change, so a second tab or a later try never moves the time.
  const after = await Battle.findOneAndUpdate({ _id: b._id, state: "on", [`${spot}.at`]: null }, { $max: { [`${spot}.passed`]: passed }, $inc: { [`${spot}.tries`]: 1, rev: 1 }, ...(solved && { $set: { [`${spot}.at`]: Math.max(0, Math.min(now, +new Date(b.endsAt!)) - +new Date(b.startsAt!)) } }) } as object, { returnDocument: "after" }).lean<BattleDoc>();
  if (after && after[m].every((x) => x.at !== null)) await settle(after);
}
/** A design in a battle. It is measured in the browser and held to the same limits as in Design practice. */
export async function battleDesign(input: unknown) {
  return run(BATTLERS, z.object({ id: zId, at: z.number().int().min(0).max(9), html: z.string().max(40_000), css: z.string().max(40_000), parts: z.array(z.object({ part: z.enum(Object.keys(PARTS) as [Part, ...Part[]]), got: z.number().finite() })).max(5), found: z.array(z.string().max(200)).max(8) }), input, async (d, user) => {
    await rateLimit("design-check", user.id, 120, 3600);
    const { b, item, now } = await enter(user, d.id, d.at, "design"), m = markDesign(taskOf(item)!, d);
    // Only a finished one goes into Practice, so a race never writes over work somebody left half done.
    if (m.solved) { const old = (await designsOf(user.id)).find((r) => r.task === item); if (!old?.solvedAt && (await keepDesign(user.id, item, d, m, old ?? null))) { revalidatePath("/design"); for (const c of await solvedHomework(user, `design:${item}`)) revalidatePath(`/classes/${c}`, "layout"); } }
    await score(b, user, d.at, now, Math.floor(m.points * 10), m.solved);
    return { data: { passed: Math.floor(m.points * 10), solved: m.solved, battle: await view(user, d.id) } };
  });
}
/** SQL or pandas in a battle. It runs in the browser, as in the Data labs. */
export async function battleDataWork(input: unknown) {
  return run(BATTLERS, z.object({ id: zId, at: z.number().int().min(0).max(9), code: z.string().max(30_000), checks: z.array(z.boolean()).min(1).max(12) }), input, async (d, user) => {
    await rateLimit("datalab-check", user.id, 150, 600);
    const { b, item, now } = await enter(user, d.id, d.at, "data"), { task, track } = findTask(item)!, m = markData(task, d.code, d.checks);
    if (m.solved) { const old = (await dataLabRows(user.id)).find((r) => r.task === item); if (!old?.solvedAt && (await keepData(user.id, track, item, d.code, m, old))) { for (const p of ["/problems", "/data-lab", `/data-lab/${track}`]) revalidatePath(p); for (const c of await solvedHomework(user, `data:${item}`)) revalidatePath(`/classes/${c}`, "layout"); } }
    await score(b, user, d.at, now, m.passed, m.solved);
    return { data: { passed: m.passed, solved: m.solved, battle: await view(user, d.id) } };
  });
}
/** One answer in a battle. The browser runs the code, and the comparing happens here, as in Practice. */
export async function battleSubmit(input: unknown) {
  return run<z.ZodType<{ id: string; at: number; lang: (typeof LOGIC_LANGS)[number]; code: string; key: string; results: { out: string; err: string; ended: "ok" | "failed" | "slow" }[] }>, { rows: CheckRow[]; passed: number; total: number; battle: BattleView }>(BATTLERS, z.object({ id: zId, at: z.number().int().min(0).max(9), lang: z.enum(LOGIC_LANGS), code: z.string().max(50_000), key: z.string().max(20), results: z.array(z.object({ out: z.string().max(8000), err: z.string().max(4000), ended: z.enum(["ok", "failed", "slow"]) })).max(12) }), input, async (d, user) => {
    await rateLimit("check", user.id, 120, 600);
    const { b, item, now } = await enter(user, d.id, d.at, "logic"), p = problemOf(item);
    if (!p) throw new UserError("This battle is over.");
    if (testsKey(p.tests) !== d.key || d.results.length !== p.tests.length) throw new UserError("Refresh the page, then submit again.");
    const marked = gradeRows(p.tests, d.results), passed = marked.filter((r) => r.pass).length, total = marked.length, solved = passed === total;
    if (solved) {
      const rows = await solvesOf(user.id);
      if (!rows.some((r) => r.problem === p.id && r.lang === d.lang && r.solvedAt)) {
        const { isNew } = await recordSolve(user.id, rows, { id: p.id, lang: d.lang, code: d.code }, passed, total);
        if (isNew) { revalidatePath("/problems"); revalidatePath("/results"); for (const c of await solvedHomework(user, `logic:${p.id}`)) revalidatePath(`/classes/${c}`, "layout"); }
      }
    }
    await score(b, user, d.at, now, passed, solved);
    return { data: { rows: forStudent(marked), passed, total, battle: await view(user, d.id) } };
  });
}
export async function giveUp(input: unknown) {
  return run(BATTLERS, z.object({ id: zId }), input, async (d, user) => {
    const b = await Battle.findOne({ _id: d.id, state: "on", $or: [{ a: user.id }, { b: user.id }] }).lean<BattleDoc>();
    if (b) await settle(b, user.id);
  });
}
