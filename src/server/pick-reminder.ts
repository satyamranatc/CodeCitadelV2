import "server-only";
import { OUR_POST, Post, User } from "@/lib/models";
import { luckOf, REMIND_ONE_IN } from "@/lib/roam";
import type { PickType } from "@/lib/picks";
import type { ReadyUser } from "@/lib/session";
import type { PostDoc, UserDoc } from "@/lib/types";
import { apartFrom, inExam } from "./community";

export interface Reminder { id: string; type: PickType; title: string; by: string }
/** On some days, for some people: one thing a teacher has recommended, for Aethria to mention. The same all day for one person, so asking twice changes nothing. */
export async function pickToday(user: ReadyUser, day: string): Promise<Reminder | null> {
  if (luckOf(`${user.id}:${day}`) >= 1 / REMIND_ONE_IN || (await inExam(user))) return null;
  // Three reports take a post out of the feed until a teacher has looked, and out of here too.
  const rows = await Post.find({ ...OUR_POST, kind: "pick", author: { $nin: await apartFrom(user.id) }, "pick.title": { $exists: true }, "reports.2": { $exists: false } } as object).sort({ _id: -1 }).limit(100).select("author pick").lean<PostDoc[]>();
  const p = rows[Math.floor(luckOf(`${day}:${user.id}`) * rows.length)], who = p && (await User.findById(p.author).select("name").lean<UserDoc>());
  return p?.pick && who ? { id: String(p._id), type: p.pick.type, title: p.pick.title, by: who.name } : null;
}
