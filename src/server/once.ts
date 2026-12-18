import "server-only";
import { cache } from "react";
import { Batch, Member, User } from "@/lib/models";
import type { BatchDoc, Id, MemberDoc, UserDoc } from "@/lib/types";

/**
 * Reads that several parts of one page need, made once for that page view. Nothing here outlives the page, so a hidden
 * photo or a pause shows on the very next one. Outside a page, such as in an API route, each call simply reads.
 * Never change what these return: the rest of the page is looking at the same object.
 */
export const memberOf = cache((id: string) => Member.findById(id).lean<MemberDoc>().exec());

/** Every class a student is in, archived ones too, newest first. */
export const classesOf = cache((student: string) => Batch.find({ students: student }).select("name code teacherId subjectId students section room slots archivedAt createdAt").sort({ createdAt: -1 }).lean<BatchDoc[]>().exec());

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
