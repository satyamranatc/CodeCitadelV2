import "server-only";
import { Types } from "mongoose";
import { type Call, callOf, type Counts, jokesFrom } from "@/lib/aethria-says";

import { cached } from "@/lib/cached";
import { dayKey } from "@/lib/format";
import { Batch, LiveSession, Member, OUR_POST, Post, Presence, Register, Solve } from "@/lib/models";
import { HERE_MS } from "@/lib/presence";
import { can, isStaffRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, Id, MemberDoc } from "@/lib/types";
import { registerId } from "./attendance";
import { classesTaught } from "./taught";

export interface You { /** "Satyam Sir", "Asha", or empty. */ you: string; /** They teach or manage, and haven't said yet how they want to be called. */ ask: boolean; jokes: string[] }
const FEW_MINUTES = 5 * 60_000;
/** Posts in Community since midnight in India. An id begins with its time, so the index on it is enough. */
const postsToday = () => cached("aethria:posts", FEW_MINUTES, () => Post.countDocuments({ ...OUR_POST, "reports.2": { $exists: false }, _id: { $gte: Types.ObjectId.createFromTime(+new Date(`${dayKey(new Date())}T00:00:00+05:30`) / 1000) } } as object));

/** The classes this person looks after, only as numbers: every class for management and The Architect, their own for a teacher. */
async function staffCounts(user: ReadyUser): Promise<Counts> {
  const classes = await classesTaught(user), ids = classes.map((c) => c._id), theirs = new Set(classes.flatMap((c) => c.students.map(String))), today = dayKey(new Date());
  const [live, held, here, posts] = await Promise.all([
    LiveSession.countDocuments({ status: "live", batch: { $in: ids } }), Register.countDocuments({ _id: { $in: ids.map((id) => registerId(String(id), today)) }, held: true }),
    Presence.find({ at: { $gt: new Date(Date.now() - HERE_MS) } }).select("_id").lean<{ _id: string }[]>(), postsToday(),
  ]);
  return { classes: classes.length, live, held, online: here.filter((p) => theirs.has(String(p._id))).length, students: theirs.size, posts, solved: 0 };
}
async function learnerCounts(user: ReadyUser): Promise<Counts> {
  const mine = (await Batch.find({ students: user.id, archivedAt: null }).select("_id").lean<Pick<BatchDoc, "_id">[]>()).map((b) => b._id as Id);
  const [live, solved, posts] = await Promise.all([mine.length ? LiveSession.countDocuments({ status: "live", batch: { $in: mine } }) : 0, Solve.distinct("problem", { _id: { $gte: `${user.id}:`, $lt: `${user.id};` }, solvedAt: { $ne: null } }), postsToday()]);
  return { classes: mine.length, live, held: 0, online: 0, students: 0, posts, solved: solved.length };
}
export async function aboutYou(user: ReadyUser): Promise<You> {
  const staff = isStaffRole(user.role), key = staff && can(user, "reports:view:institute") ? "institute" : user.id;
  const [member, counts] = await Promise.all([
    staff ? Member.findById(user.id).select("call").lean<Pick<MemberDoc, "call">>() : null,
    // Without the numbers she still knows the name.
    cached(`aethria:counts:${key}`, FEW_MINUTES, () => (staff ? staffCounts(user) : learnerCounts(user))).catch((e: unknown) => { console.error("[aethria]", e); return null; }),
  ]);
  const call: Call | null = member?.call ?? null;
  return { you: callOf(user.name, call), ask: staff && !call, jokes: counts ? jokesFrom(user.role, counts) : [] };
}
