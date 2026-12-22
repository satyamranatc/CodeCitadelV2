"use server";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { ASK_SECONDS, COUNTDOWN_SECONDS, GRACE_MS, ONLINE_MS, SIZES, type BattleView } from "@/lib/battle";
import { forStudent, gradeRows, testsKey, type CheckRow } from "@/lib/checks";
import { LOGIC_LANGS } from "@/lib/logic";
import { Battle, Member, Online, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BattleDoc, Role, UserDoc } from "@/lib/types";
import { battleView, BATTLERS, liveBattle, settle } from "../battle";
import { apartFrom, inExam } from "../community";
import { solvedHomework } from "../homework";
import { pickFor, problemOf, recordSolve, solvesOf } from "../logic";
import { memberOf } from "../once";
import { isLocked, refuseLocked } from "../unlock";

const DAY = 86_400_000, blank = (items: string[]) => items.map((id) => ({ passed: 0, total: problemOf(id)!.tests.length, tries: 0, at: null }));
/** The same doors as the rest of Practice, and a teacher's pause closes this one too. */
async function ready(user: ReadyUser) {
  if (await inExam(user)) throw new UserError("Battles are closed to you until your exam ends.");
  await refuseLocked(user);
  const me = await memberOf(user.id);
  if (me?.removed || me?.paused) throw new UserError("A teacher has paused you in the community, so you can't battle right now.");
}

/** Asks someone who is online. Only one challenge waits at a time. */
export async function challenge(input: unknown) {
  return run(BATTLERS, z.object({ id: zId, size: z.number().int().min(0).max(SIZES.length - 1) }), input, async (d, user) => {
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
    const { count, minutes } = SIZES[d.size]!, now = Date.now();
    await Battle.updateMany({ a: user.id, state: "asked" }, { $set: { state: "no" } });
    const b = await Battle.create({ a: user.id, b: d.id, state: "asked", count, minutes, askUntil: new Date(now + ASK_SECONDS * 1000), goneAt: new Date(now + DAY) } as object) as unknown as BattleDoc;
    return { data: { id: String(b._id) } };
  });
}

/** Says yes or no. A yes picks the questions and starts the clock for both. */
export async function answerChallenge(input: unknown) {
  return run(BATTLERS, z.object({ id: zId, yes: z.boolean() }), input, async (d, user) => {
    const ask = { _id: d.id, b: user.id, state: "asked" as const, askUntil: { $gt: new Date() } };
    if (!d.yes) { await Battle.updateOne(ask, { $set: { state: "no" } }); return {}; }
    await ready(user);
    const b = await Battle.findOne(ask).lean<BattleDoc>();
    if (!b) throw new UserError("That challenge has run out. Send one back.");
    const from = String(b.a), [mine, theirs, a, bRows, apart] = await Promise.all([liveBattle(user.id), liveBattle(from), solvesOf(from), solvesOf(user.id), apartFrom(user.id)]);
    if (apart.includes(from)) throw new UserError("That challenge has run out.");
    if (mine) throw new UserError("You are already in a battle. Finish that one first.");
    if (theirs) throw new UserError("They have just started another battle.");
    const items = pickFor(a, bRows, b.count), start = Date.now() + COUNTDOWN_SECONDS * 1000, end = start + b.minutes * 60_000;
    // Asked with the same conditions again, so pressing twice starts it once.
    const on = await Battle.findOneAndUpdate(ask, { $set: { state: "on", items, am: blank(items), bm: blank(items), startsAt: new Date(start), endsAt: new Date(end), goneAt: new Date(end + 180 * DAY) }, $inc: { rev: 1 } }).lean();
    if (!on) throw new UserError("That challenge has run out. Send one back.");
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
/** One answer in a battle. The browser runs the code, and the comparing happens here, as in Practice. */
export async function battleSubmit(input: unknown) {
  return run<z.ZodType<{ id: string; at: number; lang: (typeof LOGIC_LANGS)[number]; code: string; key: string; results: { out: string; err: string; ended: "ok" | "failed" | "slow" }[] }>, { rows: CheckRow[]; passed: number; total: number; battle: BattleView }>(BATTLERS, z.object({ id: zId, at: z.number().int().min(0).max(9), lang: z.enum(LOGIC_LANGS), code: z.string().max(50_000), key: z.string().max(20), results: z.array(z.object({ out: z.string().max(8000), err: z.string().max(4000), ended: z.enum(["ok", "failed", "slow"]) })).max(12) }), input, async (d, user) => {
    await rateLimit("check", user.id, 120, 600);
    const b = await Battle.findOne({ _id: d.id, state: "on", $or: [{ a: user.id }, { b: user.id }] }).lean<BattleDoc>(), now = Date.now(), p = b && problemOf(b.items[d.at] ?? "");
    if (!b || !p || !b.startsAt || !b.endsAt || now > +new Date(b.endsAt) + GRACE_MS) throw new UserError("This battle is over.");
    if (now < +new Date(b.startsAt)) throw new UserError("Wait for the start.");
    if (await inExam(user)) throw new UserError("Battles are closed to you until your exam ends.");
    if (testsKey(p.tests) !== d.key || d.results.length !== p.tests.length) throw new UserError("Refresh the page, then submit again.");
    const m = String(b.a) === user.id ? "am" : "bm", marked = gradeRows(p.tests, d.results), passed = marked.filter((r) => r.pass).length, total = marked.length, solved = passed === total, spot = `${m}.${d.at}`;
    // Only a question that isn't solved yet can change, so a second tab or a later try never moves the time.
    const after = await Battle.findOneAndUpdate({ _id: b._id, state: "on", [`${spot}.at`]: null }, { $max: { [`${spot}.passed`]: passed }, $inc: { [`${spot}.tries`]: 1, rev: 1 }, ...(solved && { $set: { [`${spot}.at`]: Math.max(0, Math.min(now, +new Date(b.endsAt)) - +new Date(b.startsAt)) } }) } as object, { returnDocument: "after" }).lean<BattleDoc>();
    if (solved) {
      const rows = await solvesOf(user.id);
      if (!rows.some((r) => r.problem === p.id && r.lang === d.lang && r.solvedAt)) {
        const { isNew } = await recordSolve(user.id, rows, { id: p.id, lang: d.lang, code: d.code }, passed, total);
        if (isNew) { revalidatePath("/problems"); revalidatePath("/results"); for (const c of await solvedHomework(user, `logic:${p.id}`)) revalidatePath(`/classes/${c}`, "layout"); }
      }
    }
    if (after && after[m].every((x) => x.at !== null)) await settle(after);
    return { data: { rows: forStudent(marked), passed, total, battle: await view(user, d.id) } };
  });
}
export async function giveUp(input: unknown) {
  return run(BATTLERS, z.object({ id: zId }), input, async (d, user) => {
    const b = await Battle.findOne({ _id: d.id, state: "on", $or: [{ a: user.id }, { b: user.id }] }).lean<BattleDoc>();
    if (b) await settle(b, user.id);
  });
}
