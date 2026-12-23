import "server-only";
import { Types } from "mongoose";
import { GRACE_MS, KINDS, ONLINE_MS, solvedIn, winnerOf, type AskView, type BattleKind, type BattleView, type Fighter, type Lobby, type PastBattle } from "@/lib/battle";
import { Battle, Member, Online } from "@/lib/models";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BattleDoc, Id, Role } from "@/lib/types";
import { taskOf } from "@/lib/design/tasks";
import { apartFrom, inExam, writersAmong } from "./community";
import { battleData, checkCount, findTask } from "./data-lab";
import { battleQuestion, problemOf } from "./logic";
import { facesOf, memberOf } from "./once";

/** Who battles: people who practise. Students and testers meet each other, people from the fellowship meet each other. */
export const BATTLERS: Role[] = ["student", "tester", "fellowship"];
export const mayBattle = (user: Pick<ReadyUser, "role">) => BATTLERS.includes(user.role);

const kindOf = (b: Pick<BattleDoc, "kind">): BattleKind => (b.kind && b.kind in KINDS ? b.kind : "logic");
/** One question of any kind: its name, how many checks it has, and where it lives in Practice. A design is out of 100, the match. */
export function itemOf(kind: BattleKind, id: string) {
  if (kind === "design") { const t = taskOf(id); return t && { title: t.title, total: 100, href: `/design/${id}` }; }
  if (kind === "data") { const f = findTask(id); return f && { title: f.task.title, total: checkCount(f.task), href: `/data-lab/${f.track}/${id}` }; }
  const p = problemOf(id); return p && { title: p.title, total: p.tests.length, href: `/problems/${id}` };
}

async function fighters(all: (Id | null)[]) {
  const ids = all.filter((id): id is Id => Boolean(id)), found = await facesOf(ids), map = new Map([...found.values()].map((u) => [String(u._id), { id: String(u._id), name: u.name, ...(u.photo && { photo: u.photo }) }]));
  return (id: Id | null): Fighter => map.get(String(id)) ?? { id: "", name: "Former member" };
}
const answerable = () => ({ state: "asked" as const, askUntil: { $gt: new Date() } });
const aboutOf = (b: Pick<BattleDoc, "about">) => (b.about ? { name: b.about.name, one: b.about.one } : null);
const askView = (b: BattleDoc, who: Fighter): AskView => ({ id: String(b._id), who, kind: kindOf(b), about: aboutOf(b), open: !b.b, count: b.count, minutes: b.minutes, left: Math.max(0, +new Date(b.askUntil) - Date.now()) });
/** The battle this person is in right now, if any. One that ran out of time is not one any more. */
export const liveBattle = (id: string) => Battle.findOne({ $or: [{ a: id }, { b: id }], state: "on", endsAt: { $gt: new Date() } }).select("_id").lean<Pick<BattleDoc, "_id">>();

/** Says "I'm here", and gives back the challenges waiting for an answer. Nothing happens during an exam, or for someone who switched Battle off. */
export async function here(user: ReadyUser): Promise<AskView[]> {
  if (!mayBattle(user)) return [];
  const member = await memberOf(user.id);
  if (member?.noBattles || member?.removed) return [];
  const [, rows] = await Promise.all([
    Online.updateOne({ _id: user.id }, { $set: { at: new Date(), learner: isLearnerRole(user.role) } }, { upsert: true }),
    // Asked by name, or asked to everyone in the same group.
    Battle.find({ $or: [{ b: user.id }, { b: null, learner: isLearnerRole(user.role), a: { $ne: user.id } }], ...answerable() }).sort({ _id: -1 }).limit(5).lean<BattleDoc[]>(),
  ]);
  if (!rows.length || (await inExam(user))) return [];
  const [who, apart] = await Promise.all([fighters(rows.map((r) => r.a)), apartFrom(user.id)]);
  return rows.filter((r) => !apart.includes(String(r.a))).map((r) => askView(r, who(r.a)));
}

/** Everything the lobby shows, asked for again every few seconds. */
export async function lobby(user: ReadyUser): Promise<Lobby> {
  const since = new Date(Date.now() - ONLINE_MS);
  const [asked, member, apart, near, sent, live] = await Promise.all([
    here(user), memberOf(user.id), apartFrom(user.id),
    Online.find({ at: { $gt: since }, learner: isLearnerRole(user.role), _id: { $ne: user.id } }).sort({ at: -1 }).limit(60).lean<{ _id: string }[]>(),
    Battle.findOne({ a: user.id, ...answerable() }).sort({ _id: -1 }).lean<BattleDoc>(), liveBattle(user.id),
  ]);
  const ids = near.map((n) => n._id).filter((id) => !apart.includes(id)), refs = ids.map((id) => new Types.ObjectId(id));
  // Someone writing an exam is online too, but nobody may see or disturb them.
  const [who, off, busy, writing] = await Promise.all([
    fighters([...refs, ...(sent ? [sent.b] : [])]),
    Member.find({ _id: { $in: refs }, $or: [{ noBattles: true }, { removed: true }] }).select("_id").lean<{ _id: Id }[]>(),
    Battle.find({ $or: [{ a: { $in: refs } }, { b: { $in: refs } }], state: "on", endsAt: { $gt: new Date() } }).select("a b").lean<Pick<BattleDoc, "a" | "b">[]>(), writersAmong(ids),
  ]);
  const hidden = new Set(off.map((m) => String(m._id))), fighting = new Set(busy.flatMap((b) => [String(b.a), String(b.b)]));
  return {
    online: ids.filter((id) => !hidden.has(id) && !writing.has(id)).map((id) => ({ ...who(id as unknown as Id), busy: fighting.has(id) })).filter((p) => p.id).sort((x, y) => Number(x.busy) - Number(y.busy) || x.name.localeCompare(y.name)),
    asked, sent: sent ? askView(sent, who(sent.b)) : null, live: live ? String(live._id) : null, visible: !member?.noBattles,
  };
}

const sideOf = (b: Pick<BattleDoc, "a" | "b">, id: string) => (String(b.a) === id ? "a" : String(b.b) === id ? "b" : null);
/** Ends a battle once, whoever asks first. */
export async function settle(b: BattleDoc, quit?: string) {
  const side = quit ? (sideOf(b, quit) === "a" ? "b" : "a") : winnerOf(b.am, b.bm);
  const over = await Battle.findOneAndUpdate({ _id: b._id, state: "on" }, { $set: { state: "over", winner: side ? b[side] : null, quit: quit ?? null }, $inc: { rev: 1 } }, { returnDocument: "after" }).lean<BattleDoc>();
  return over ?? (await Battle.findById(b._id).lean<BattleDoc>())!;
}
/** Nothing runs in the background to end a battle. Whoever looks first after the time is up closes it. */
const fresh = async (b: BattleDoc) => (b.state === "on" && b.endsAt && Date.now() > +new Date(b.endsAt) + GRACE_MS ? settle(b) : b);

/** The battle as one of its two people sees it. Null when it isn't theirs, or never began. `v` is what their screen has already. */
export async function battleView(user: ReadyUser, id: string, v?: number): Promise<BattleView | null | "same"> {
  const found = await Battle.findOne({ _id: id, $or: [{ a: user.id }, { b: user.id }] }).lean<BattleDoc>();
  if (!found || !found.startsAt || !found.endsAt) return null;
  const b = await fresh(found);
  if (v !== undefined && b.rev === v) return "same";
  const side = sideOf(b, user.id)!, other = side === "a" ? "b" : "a", who = await fighters([b.a, b.b]), now = Date.now(), winner = b.winner && String(b.winner), quit = b.quit && String(b.quit);
  const marks = (s: "a" | "b") => (s === "a" ? b.am : b.bm).map(({ passed, total, tries, at }) => ({ passed, total, tries, at }));
  return {
    id, v: b.rev, kind: kindOf(b), state: b.state === "over" ? "over" : "on", me: who(b[side]), rival: who(b[other]), mine: marks(side), theirs: marks(other), minutes: b.minutes,
    startsIn: +new Date(b.startsAt!) - now, endsIn: +new Date(b.endsAt!) - now, result: b.state !== "over" ? null : !winner ? "draw" : winner === user.id ? "won" : "lost", quit: quit ? (quit === user.id ? "me" : "rival") : null,
    items: b.items.map((x) => { const it = itemOf(kindOf(b), x); return { id: x, title: it?.title ?? "A question", href: it?.href ?? "/problems" }; }),
  };
}
/** What the room needs to show and run each question. */
export function battleWork({ kind, items }: Pick<BattleView, "kind" | "items">) {
  const each = <T>(f: (id: string) => T | null) => items.flatMap(({ id }) => { const x = f(id); return x ? [x] : []; });
  return kind === "design" ? { kind, list: each(taskOf) } : kind === "data" ? { kind, list: each(battleData) } : { kind, list: each((id) => { const p = problemOf(id); return p && battleQuestion(p); }) };
}
export type BattleWork = ReturnType<typeof battleWork>;

/** Earlier battles, newest first, and how many were won. */
export async function pastBattles(user: ReadyUser): Promise<{ won: number; played: number; rows: PastBattle[] }> {
  const mine = { $or: [{ a: user.id }, { b: user.id }], state: "over" as const };
  const [rows, won, played] = await Promise.all([Battle.find(mine).sort({ _id: -1 }).limit(6).lean<BattleDoc[]>(), Battle.countDocuments({ ...mine, winner: user.id }), Battle.countDocuments(mine)]), who = await fighters(rows.flatMap((r) => [r.a, r.b]));
  return { won, played, rows: rows.map((r) => {
    const a = String(r.a) === user.id, w = r.winner && String(r.winner);
    return { id: String(r._id), who: who(a ? r.b : r.a), kind: kindOf(r), about: aboutOf(r), mine: solvedIn(a ? r.am : r.bm), theirs: solvedIn(a ? r.bm : r.am), count: r.count, result: !w ? "draw" : w === user.id ? "won" : "lost", at: new Date(r.createdAt).toISOString() };
  }) };
}
