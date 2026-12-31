"use server";
import { revalidatePath } from "next/cache";
import { after as later } from "next/server";
import { z } from "zod";
import { run, UserError, zId, zText } from "@/lib/action";
import { Block, Chat, ChatMessage, ChatReport, Member, Notice, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { callsAethria, zMentions } from "@/lib/mentions";
import { photoBytes, zPhoto } from "@/lib/sent-photo";
import { roleOf } from "@/lib/admins";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { ChatDoc, ChatMessageDoc, ChatReportDoc, UserDoc } from "@/lib/types";
import { aethriaAnswers, aethriaJoinsChat } from "../aethria";
import { apartFrom, canModerate, mayWrite } from "../community";
import { keepMentions, kept as named } from "../mentions";
import { ASKS, chatOf, chatWith, classPeople, dropExpiredChats, findPeople, followGap, isAethria, lineOf, messagesShut, NEEDS_CLASS, reachable } from "../messages";
import { needsClass } from "../once";
import { dropOldChatPhotos, forgetChatPhotos, keepChatPhoto } from "../chat-photos";
import { checkChatPhoto, refuseBadWords } from "../moderate";
import { push } from "../push";
import { tidyMessage } from "../tidy";

const one = z.object({ id: zId });
async function refuseShut(user: ReadyUser) {
  const why = await messagesShut(user);
  if (why) throw new UserError(why === "tester" ? "Testing accounts cannot send or receive messages." : why === "exam" ? "Messages are closed to you until your exam ends." : "You have been removed from the community by a teacher.");
}

/** Sends one message. The first ones to someone new are a request: three at most until they answer. */
export async function sendMessage(input: unknown) {
  return run([], z.object({ id: zId, text: z.string().trim().max(1000, "Your message can be at most 1000 characters."), image: zPhoto.nullish(), after: zId.optional(), mentions: zMentions }), input, async ({ id: to, text, image, after, mentions }, user) => {
    if (!text && !image) throw new UserError("Write something, or add a photo.");
    if (to === user.id) throw new UserError("You can't write to yourself.");
    refuseBadWords(text);
    // Asked together, so a message waits for the slowest of these instead of all of them in turn.
    const [other, apart, them, noClass] = await Promise.all([
      reachable(to), apartFrom(user.id), Member.findById(to).select("removed").lean<{ removed?: boolean }>(), needsClass(user),
      mayWrite(user), rateLimit("dm", user.id, 30, 60), rateLimit("dm-day", user.id, 600, 86_400),
    ]);
    if (noClass) throw new UserError(NEEDS_CLASS);
    // The same words whether they blocked you or left, so nobody learns from this that they were blocked.
    if (!other || apart.includes(to) || (them?.removed && roleOf(other) === "student")) throw new UserError("You can't message this person.");
    if (await followGap(user, other)) throw new UserError(`You can chat once you and ${other.name.split(" ")[0]} follow each other.`);
    const id = chatOf(user.id, to), bytes = image ? photoBytes(image) : null;
    if (bytes) {
      await rateLimit("dm-photo", user.id, isStaff(user) ? 100 : 30, 86_400);
      await checkChatPhoto(user, bytes);
    }
    // One step in the database, so two tabs can't slip past the limit together.
    const claim = () => Chat.findOneAndUpdate({ _id: id, $or: [{ open: true }, { startedBy: { $ne: user.id } }, { asks: { $lt: ASKS } }] }, { $inc: { asks: 1 } }).select("open startedBy").lean<ChatDoc>();
    let chat = await claim();
    if (!chat && !(await Chat.exists({ _id: id }))) {
      await rateLimit("dm-new", user.id, isStaff(user) ? 100 : 15, 86_400);
      // A teacher writing to a student needs no permission, and Aethria always has time.
      await Chat.updateOne({ _id: id }, { $setOnInsert: { people: [user.id, to], startedBy: user.id, open: isStaff(user) || isAethria(other), asks: 0, last: null, unread: {}, cleared: {}, gone: [] } }, { upsert: true });
      chat = await claim();
    }
    if (!chat) throw new UserError(`You can write more once ${other.name.split(" ")[0]} answers.`);
    // The message goes in before the chat is marked as changed, so nobody is told about one that isn't there yet.
    const kept = image && bytes ? await keepChatPhoto(id, image, bytes) : null;
    const made = await ChatMessage.create({ chat: id, from: user.id, text, ...named(await keepMentions(user, text, mentions)), ...(kept && { image: kept }) });
    await Chat.updateOne({ _id: id }, { $set: { last: { text: lineOf({ text, image: kept }), from: user.id, at: (made as unknown as ChatMessageDoc).createdAt }, [`unread.${user.id}`]: 0, ...(!chat.open && String(chat.startedBy) !== user.id && { open: true }) }, $inc: { [`unread.${to}`]: 1 } });
    // The words stay out of it: a phone shows this to whoever is looking at it.
    if (!isAethria(other)) push([to], { title: user.name, body: kept ? "Sent you a photo" : "Sent you a message", href: `/messages/${user.id}`, channel: "messages", tag: `chat:${user.id}` });
    if (isAethria(other)) later(() => aethriaAnswers({ id: user.id, name: user.name }, bytes));
    else if (callsAethria(text)) later(() => aethriaJoinsChat({ id: user.id, name: user.name }, { id: to, name: other.name }, text));
    // Opportunistically sweep messages & photos older than 6 hours (throttled to every 15 min per instance).
    later(() => dropExpiredChats().then((r) => (r.messages > 0 ? dropOldChatPhotos() : undefined)).catch(() => {}));
    return { data: await chatWith(user, to, { after }) };
  });
}
/** Staff can have a rough message written neatly before they send it. They see it first, and sending stays a step of its own. */
export async function tidy(input: unknown) {
  return run(["teacher", "management", "management_plus", "admin"], z.object({ text: zText(1000, "Your message") }), input, async ({ text }, user) => {
    refuseBadWords(text); await refuseShut(user);
    await Promise.all([rateLimit("tidy", user.id, 10, 60), rateLimit("tidy-day", user.id, 200, 86_400)]);
    return { data: await tidyMessage(text) };
  });
}
/** `quiet` is for a chat that is already on screen: its badge is gone, so the page around it needn't be drawn again for every message. */
export async function readChat(input: unknown) {
  return run([], one.extend({ quiet: z.boolean().default(false) }), input, async ({ id, quiet }, user) => {
    const r = await Chat.updateOne({ _id: chatOf(user.id, id), people: user.id, [`unread.${user.id}`]: { $gt: 0 } }, { $set: { [`unread.${user.id}`]: 0 } }, { timestamps: false });
    if (r.modifiedCount && !quiet) revalidatePath("/(app)", "layout");
  });
}
/** Takes back your own message, for both people. */
export async function takeBack(input: unknown) {
  return run([], one, input, async ({ id }, user) => {
    const m = await ChatMessage.findOneAndUpdate({ _id: id, from: user.id, gone: { $ne: true } }, { $set: { gone: true, text: "" }, $unset: { image: 1 } }).lean<ChatMessageDoc>();
    if (!m) return;
    const to = m.chat.split(":").find((p) => p !== user.id)!, [last, newer] = await Promise.all([
      ChatMessage.findOne({ chat: m.chat, gone: { $ne: true } }).sort({ _id: -1 }).lean<ChatMessageDoc>(),
      ChatMessage.countDocuments({ chat: m.chat, from: { $ne: to }, gone: { $ne: true }, _id: { $gt: m._id } }),
    ]);
    // The unread ones are the newest, so this was one of them when fewer came after it than are unread. Then it no longer counts.
    await Chat.updateOne({ _id: m.chat, [`unread.${to}`]: { $gt: newer } }, { $inc: { [`unread.${to}`]: -1 } });
    await Chat.updateOne({ _id: m.chat }, { $push: { gone: { $each: [id], $slice: -40 } }, $set: { last: last && { text: lineOf(last), from: last.from, at: last.createdAt } } });
    if (m.image) await forgetChatPhotos([m.image.id]);
  });
}
/** Empties the chat for the person who asks. The other one keeps theirs. */
export async function clearChat(input: unknown) {
  return run([], one, input, async ({ id }, user) => {
    await Chat.updateOne({ _id: chatOf(user.id, id), people: user.id }, { $set: { [`cleared.${user.id}`]: new Date(), [`unread.${user.id}`]: 0 } });
    revalidatePath("/messages", "layout");
    return { message: "Chat deleted for you" };
  });
}
export async function searchPeople(input: unknown) {
  return run([], z.object({ words: z.string().trim().min(2).max(60) }), input, async ({ words }, user) => {
    await refuseShut(user);
    await rateLimit("people", user.id, 60, 60);
    // The names of our students and teachers aren't for someone who only signed up.
    if (await needsClass(user)) throw new UserError(NEEDS_CLASS);
    return { data: await findPeople(user, words) };
  });
}

/** Who is in a class, for the office to choose somebody from. */
export async function peopleInClass(input: unknown) {
  return run([], one, input, async ({ id }, user) => {
    await refuseShut(user);
    await rateLimit("people", user.id, 60, 60);
    const people = await classPeople(user, id);
    if (!people) throw new UserError("That class isn't here any more.");
    return { data: people };
  });
}

/** Blocking ends it in both directions: no messages, no follows, no posts in each other's feed. Always allowed, also when posting is paused. */
export async function setBlock(input: unknown) {
  return run([], z.object({ id: zId, on: z.boolean() }), input, async ({ id, on }, user) => {
    if (id === user.id) throw new UserError("You can't block yourself.");
    await rateLimit("block", user.id, 40, 3600);
    if (!on) await Block.deleteOne({ _id: `${user.id}:${id}` });
    else {
      if (!(await User.exists({ _id: id }))) throw new UserError("That person has left.");
      await Block.updateOne({ _id: `${user.id}:${id}` }, { $setOnInsert: { by: user.id, who: id } }, { upsert: true });
      await Promise.all([Member.updateOne({ _id: user.id }, { $pull: { following: id } }), Member.updateOne({ _id: id }, { $pull: { following: user.id } }), Notice.deleteMany({ to: user.id, from: id }), Chat.updateOne({ _id: chatOf(user.id, id) }, { $set: { [`unread.${user.id}`]: 0 } })]);
    }
    revalidatePath("/(app)", "layout");
    return { message: on ? "Blocked. They aren't told." : "Unblocked" };
  });
}

/** Hands staff a copy of the message and the five before it. Only something you were sent can be reported. */
export async function reportMessage(input: unknown) {
  return run([], one, input, async ({ id }, user) => {
    await rateLimit("report", user.id, 20, 3600);
    const m = await ChatMessage.findById(id).lean<ChatMessageDoc>();
    if (!m || m.gone || !m.chat.split(":").includes(user.id) || String(m.from) === user.id) throw new UserError("That message can't be reported.");
    const before = await ChatMessage.find({ chat: m.chat, _id: { $lt: m._id }, gone: { $ne: true } }).sort({ _id: -1 }).limit(5).lean<ChatMessageDoc[]>();
    await ChatReport.updateOne({ _id: `${id}:${user.id}` }, { $setOnInsert: { by: user.id, author: m.from, text: m.text, ...(m.image && { image: m.image }), sentAt: m.createdAt, before: before.reverse().map((b) => ({ mine: String(b.from) === user.id, text: b.text, ...(b.image && { image: b.image }) })) } }, { upsert: true });
    return { message: "Thanks. A teacher will look at it." };
  });
}
export async function closeReport(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: z.string().regex(/^[a-f\d]{24}:[a-f\d]{24}$/) }), input, async ({ id }, user) => {
    const r = await ChatReport.findById(id).lean<ChatReportDoc>();
    if (!r) return;
    const author = await User.findById(r.author).select("role email").lean<UserDoc>();
    if (String(r.author) === user.id || !canModerate(user, (author && roleOf(author)) ?? "student")) throw new UserError("Only the office can review this one.");
    await ChatReport.deleteOne({ _id: id });
    // Ones the writer took back meanwhile were only kept for this report.
    await forgetChatPhotos([r.image, ...r.before.map((b) => b.image)].flatMap((i) => (i ? [i.id] : [])));
    revalidatePath("/community/reports");
    return { message: "Closed" };
  });
}
