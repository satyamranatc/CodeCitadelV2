import "server-only";
import { cache } from "react";
import { Batch, Member, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, Id, MemberDoc, UserDoc } from "@/lib/types";

/**
 * Reads that several parts of one page need, made once for that page view. Nothing here outlives the page, so a hidden
 * photo or a pause shows on the very next one. Outside a page, such as in an API route, each call simply reads.
 * Never change what these return: the rest of the page is looking at the same object.
 */
export const memberOf = cache((id: string) => Member.findById(id).lean<MemberDoc>().exec());

/** Every class a student is in, archived ones too, newest first. */
export const classesOf = cache((student: string) => Batch.find({ students: student }).select("name code teacherId subjectId students section room slots archivedAt createdAt").sort({ createdAt: -1 }).lean<BatchDoc[]>().exec());

const inAnyClass = cache(async (id: string) => Boolean(await Batch.exists({ students: id })));
/**
 * A student who is in no class. Anyone can sign up, so until a teacher's code lets them in they can read, but they can't write to our
 * students and teachers or look up their names. A class that has ended still counts.
 */
export const needsClass = async (user: Pick<ReadyUser, "id" | "role">) => user.role === "student" && !(await inAnyClass(user.id));
export const joinFirst = (what: string) => `Join a class first, then you can ${what}. Your teacher has the class code.`;

export type Face = Pick<UserDoc, "_id" | "name" | "role" | "email" | "photo">;
const faces = cache(() => new Map<string, Promise<Face | undefined>>());
/** Names and photos. Only the people this page hasn't asked about yet are looked up, all in one read. */
export async function facesOf(ids: Id[]): Promise<Map<string, Face>> {
  const known = faces(), all = [...new Set(ids.map(String))], fresh = all.filter((id) => !known.has(id));
  if (fresh.length) {
    const read = User.find({ _id: { $in: fresh } }).select("name role email photo").lean<UserDoc[]>().then((rows) => new Map(rows.map((u) => [String(u._id), u as Face])));
    for (const id of fresh) known.set(id, read.then((m) => m.get(id)));
  }
  const found = await Promise.all(all.map((id) => known.get(id)!));
  return new Map(found.flatMap((u) => (u ? [[String(u._id), u]] : [])));
}
