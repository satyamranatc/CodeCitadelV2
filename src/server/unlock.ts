import "server-only";
import { cache } from "react";
import mongoose from "mongoose";
import { UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { Member, OUR_POST, Post } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { MemberDoc, PostDoc } from "@/lib/types";
import { counts, unlockFrom, weekOf, type Unlock } from "@/lib/unlock";

const find = cache(async (id: string): Promise<Unlock> => {
  await connectDb();
  const now = new Date(), since = mongoose.Types.ObjectId.createFromTime(Math.floor(weekOf(now).monday / 1000));
  const [posts, member] = await Promise.all([Post.find({ author: id, _id: { $gte: since }, ...OUR_POST }).select("text code image createdAt").limit(60).lean<PostDoc[]>(), Member.findById(id).select("paused").lean<MemberDoc>()]);
  return unlockFrom(posts.filter(counts).map((p) => +new Date(p.createdAt)), now, +new mongoose.Types.ObjectId(id).getTimestamp(), Boolean(member?.paused));
});
/** Whether the practice tools are open for this person. Null means the rule isn't for them: it is only for students. Exams, classes and live classes never ask. */
export const unlockOf = async (user: Pick<ReadyUser, "id" | "role">) => (user.role === "student" ? find(user.id) : null);
export const isLocked = async (user: Pick<ReadyUser, "id" | "role">) => (await unlockOf(user))?.open === false;
export async function refuseLocked(user: ReadyUser) {
  if (await isLocked(user)) throw new UserError("Post something in the community first, and this opens again.");
}
