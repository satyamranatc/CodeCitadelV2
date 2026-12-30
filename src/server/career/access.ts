import "server-only";
import { cache } from "react";
import { UserError } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { requirePageUser, requireUser, type ReadyUser } from "@/lib/session";
import { backToExam, inExam } from "../community";

/** Ids start with the owner's, so nobody can name somebody else's, and the built-in index finds all of one person's. */
export const ownId = (user: ReadyUser, id: string) => `${user.id}:${id}`;
export const allOf = (user: ReadyUser) => ({ $gte: `${user.id}:`, $lt: `${user.id};` });
export const bareId = (id: string) => id.split(":")[1]!;
/** An interviewer that answers back would help in an exam, so Career closes like Labs does. */
export async function careerUser() {
  const user = await requireUser();
  if (await inExam(user)) throw new UserError("Career is closed to you until your exam ends.");
  return user;
}
export const openCareer = cache(async () => { const user = await requirePageUser(); await connectDb(); await backToExam(user); return user; });
