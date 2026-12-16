import "server-only";
import { notesOf, type PastTalk } from "@/lib/communication";
import { Talk } from "@/lib/models";
import type { TalkDoc } from "@/lib/types";

/** Adds one answer to its talk, and begins the talk if this is the first. The person's id always comes from the session. */
export async function keepAnswer(userId: string, began: number, about: Pick<TalkDoc, "mode" | "topic" | "lang">, answer: TalkDoc["turns"][number]) {
  await Talk.updateOne({ _id: `${userId}:${began}` }, { $setOnInsert: { user: userId, ...about }, $set: { at: new Date() }, $push: { turns: { $each: [answer], $slice: -60 } } }, { upsert: true })
    // The coach's answer matters more to them right now than the copy of it.
    .catch((e: unknown) => console.warn("[talk]", e instanceof Error ? e.message : e));
}
/** Newest first. The id begins with the person, so this reads one short stretch of the collection's own index. */
export async function myTalks(userId: string): Promise<PastTalk[]> {
  const rows = await Talk.find({ _id: { $gt: `${userId}:`, $lt: `${userId};` } }).sort({ _id: -1 }).limit(30).lean<TalkDoc[]>();
  return rows.map((d) => ({ id: d._id, mode: d.mode, topic: d.topic, at: new Date(d.at).toISOString(), notes: notesOf(d.turns.map((t, i) => ({ id: String(i), role: "student", text: t.said, feedback: { right: t.right, wrong: t.wrong, nicer: t.nicer, score: t.score } }))) }));
}
