import "server-only";
import { cache } from "react";
import mongoose from "mongoose";
import { UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { Member, OUR_POST, Post } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { PostDoc } from "@/lib/types";
import { BEGAN, NO_CLASS, quality, unlockFrom, type Unlock } from "@/lib/unlock";
import { memberOf, needsClass } from "./once";

const find = cache(async (id: string): Promise<Unlock> => {
  await connectDb();
  const now = new Date(), since = mongoose.Types.ObjectId.createFromTime(BEGAN / 1000);
  // Every post since the rule began, because each one adds to the time the ones before it left.
  const [posts, member, noClass] = await Promise.all([Post.find({ author: id, _id: { $gte: since }, ...OUR_POST }).select("text code image createdAt").lean<PostDoc[]>(), memberOf(id), needsClass({ id, role: "student" })]);
  if (member?.paused) return { open: false, state: "locked", until: 0, at: +now };
  const u = unlockFrom(posts.filter((p) => quality(p).ok).map((p) => +new Date(p.createdAt)), now, +new mongoose.Types.ObjectId(id).getTimestamp(), false, +new Date(member?.triedAt ?? 0));
  // What they have left stays theirs. After that a post would open it again, and only somebody in a class can post.
  return noClass && !u.open ? { ...u, until: 0, noClass } : u;
});
/** Whether the practice tools are open for this person. Null means the rule isn't for them: it is only for students. Exams, classes and live classes never ask. */
export const unlockOf = async (user: Pick<ReadyUser, "id" | "role">) => (user.role === "student" ? find(user.id) : null);
export const isLocked = async (user: Pick<ReadyUser, "id" | "role">) => (await unlockOf(user))?.open === false;
/** A good post that our own check couldn't read keeps everything open for a day, so an AI that is away never locks a student out. */
export const keepOpen = (id: string) => Member.updateOne({ _id: id }, { $set: { triedAt: new Date() } }, { upsert: true });
export async function refuseLocked(user: ReadyUser) {
  const u = await unlockOf(user);
  if (u && !u.open) throw new UserError(u.noClass ? NO_CLASS[2] : "Post something in the community first, and this opens again.");
}
