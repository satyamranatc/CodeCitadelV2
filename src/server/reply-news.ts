import "server-only";
import { Member, Notice, Reply } from "@/lib/models";
import type { Id, MemberDoc, ReplyDoc } from "@/lib/types";
import { apartFrom } from "./community";
import { mailReply } from "./email-notify";
import { sendPush } from "./push";

export interface ReplyNews { /** Whose post it is, or who is answered. Nobody else hears of the reply. */ to: Id | string; from: { id: string; name: string; photo?: string }; post: string; postText: string; text: string; /** They wrote under someone else's post, and this is the answer. */ answer?: boolean }
/** "Asha replied to your post", the same words in the email and on the phone. */
export const saidOf = (n: Pick<ReplyNews, "from" | "answer">) => (n.answer ? `${n.from.name} answered you` : `${n.from.name} replied to your post`);
const clip = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 200);

/** Puts the reply under Activity, where an open page finds it within a minute. False when there is nobody to tell: their own post, or the two keep apart. */
export async function noteReply({ to, from, post, text }: ReplyNews) {
  if (String(to) === from.id || (await apartFrom(from.id)).includes(String(to))) return false;
  await Notice.updateOne({ to: String(to), from: from.id, kind: "reply", post } as object, { $set: { at: new Date(), text: clip(text) } }, { upsert: true });
  return true;
}
/** The phone, and the Architect's email, once the reply itself is saved. One that fails never stops the other. */
export async function sendReplyNews(n: ReplyNews) {
  const me = await Member.findById(n.to).select("removed").lean<MemberDoc>(); if (me?.removed) return;
  const all = await Promise.allSettled([mailReply(n, saidOf(n)), sendPush([n.to], { title: saidOf(n), body: n.text, href: `/community/${n.post}`, channel: "community", tag: `reply:${n.post}`, card: true })]);
  for (const r of all) if (r.status === "rejected") console.warn("[reply]", r.reason instanceof Error ? r.reason.message : r.reason);
}
/** A deleted reply also leaves Activity, or its words would stay readable there. If the person wrote another one, that one is shown. */
export async function forgetReply(reply: Pick<ReplyDoc, "author" | "post">) {
  const of = { from: reply.author, kind: "reply", post: reply.post } as object, other = await Reply.findOne({ post: reply.post, author: reply.author }).sort({ _id: -1 }).select("text").lean<ReplyDoc>();
  await (other ? Notice.updateMany(of, { $set: { text: clip(other.text) } }) : Notice.deleteMany(of));
}
