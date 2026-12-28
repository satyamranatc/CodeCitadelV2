import "server-only";
import { after } from "next/server";
import { UserError } from "@/lib/action";
import { type NewsKind, withKind } from "@/lib/announcement";
import { dayKey } from "@/lib/format";
import { connectDb } from "@/lib/db";
import { Batch, TelegramLink, TelegramSend, TelegramUse, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import { type Button, connectUrl, MONTH_MOST, readConnect, telegramReady, tell, tellAll, TEXT_MOST } from "@/lib/telegram";
import type { BatchDoc, TelegramLinkDoc, TelegramSendDoc } from "@/lib/types";
import { inExam, writersAmong } from "./community";

const month = () => dayKey(new Date()).slice(0, 7);
export const usedThisMonth = async () => (await TelegramUse.findById(month()).lean())?.used ?? 0;

/** What someone wrote to the bot. Only Start, with the link from Settings, and Stop mean anything. */
export async function heardFromTelegram(chat: string, text: string) {
  const [word = "", code = ""] = text.trim().split(/\s+/);
  if (/^\/stop\b/i.test(word)) { await TelegramLink.deleteMany({ chat }); return tell(chat, "Done. You won't get messages from CodeCitadel here any more. To start again, open Settings on CodeCitadel."); }
  const id = /^\/start\b/i.test(word) && code ? readConnect(code) : null, user = id && await User.findById(id).select("name").lean<{ name: string }>();
  if (id && user) {
    // One Telegram belongs to one account: the last one that was connected.
    await TelegramLink.deleteMany({ chat, _id: { $ne: id } });
    await TelegramLink.updateOne({ _id: id }, { $set: { chat, at: new Date() } }, { upsert: true });
    return tell(chat, `Hi ${user.name.split(" ")[0]}! You're connected. Changes to your class timings and news from The Prime Step will reach you here. Send /stop whenever you want it to end.`);
  }
  if (code) return tell(chat, "This link is too old. Open Settings on CodeCitadel and press Connect Telegram again.");
  if (await TelegramLink.exists({ chat })) return tell(chat, "You're connected. Nobody reads replies here, so please write to your teacher on CodeCitadel. Send /stop to stop these messages.");
  return tell(chat, "To hear about your class timings here, open Settings on CodeCitadel and press Connect Telegram.");
}

/** Every student is asked to connect until they have. A tester of the phone app and the staff are left alone. */
export async function mustConnect(user: Pick<ReadyUser, "id" | "role">) {
  if (user.role !== "student" || !telegramReady()) return false;
  await connectDb();
  return !(await TelegramLink.exists({ _id: user.id }));
}
export interface TelegramAsk { connected: boolean; /** Not now: an exam is running. */ wait?: boolean; url?: string; /** For a computer without Telegram: the phone's camera opens the same link. */ qr?: string }
export async function askTelegram(user: ReadyUser, qr: boolean): Promise<TelegramAsk> {
  if (!(await mustConnect(user))) return { connected: true };
  if (await inExam(user)) return { connected: false, wait: true };
  const url = connectUrl(user.id);
  return { connected: false, url, ...(qr && { qr: await (await import("qrcode")).default.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "L" }) }) };
}
/** Everyone who is connected, or those of one class. */
export async function audience(batch: string | null) {
  if (!batch) return { name: "Everyone", links: await TelegramLink.find().lean<TelegramLinkDoc[]>() };
  const c = await Batch.findById(batch).select("name students").lean<BatchDoc>(); if (!c) throw new UserError("That class doesn't exist.");
  return { name: c.name, links: await TelegramLink.find({ _id: { $in: c.students } }).lean<TelegramLinkDoc[]>() };
}
/** Takes the messages out of the month before one is sent, in one step, so two people sending at once can't go over the limit together. */
export async function reserve(n: number) {
  const _id = month();
  await TelegramUse.updateOne({ _id }, { $setOnInsert: { used: 0 } }, { upsert: true }).catch((e: { code?: number }) => { if (e.code !== 11000) throw e; });
  if (await TelegramUse.findOneAndUpdate({ _id, used: { $lte: MONTH_MOST - n } }, { $inc: { used: n } })) return _id;
  const left = Math.max(0, MONTH_MOST - (await usedThisMonth()));
  throw new UserError(`This needs ${n} messages, and ${left} of this month's ${MONTH_MOST.toLocaleString("en-IN")} are left. Choose one class, or wait for next month.`);
}
/** Sends it, lets go of whoever blocked the bot, and gives back what didn't arrive. Says how many it reached. */
async function sendOut(text: string, links: TelegramLinkDoc[], from: string, button?: Button) {
  const all = await tellAll(links, text, button), gone = all.filter((x) => x.how === "gone").map((x) => ({ _id: x.to._id, chat: x.to.chat })), sent = all.filter((x) => x.how === "sent").length;
  // Only if it is still that chat: they may have connected again meanwhile.
  await Promise.all([gone.length && TelegramLink.deleteMany({ $or: gone }), sent < all.length && TelegramUse.updateOne({ _id: from }, { $inc: { used: sent - all.length } })]);
  return sent;
}
export async function deliver(send: TelegramSendDoc["_id"], text: string, links: TelegramLinkDoc[], from: string) {
  await TelegramSend.updateOne({ _id: send }, { $set: { sent: await sendOut(text, links, from), done: true } });
}
/** Never cuts an emoji in half: Telegram refuses the whole message then. */
const fit = (s: string) => (s.length > TEXT_MOST ? `${s.slice(0, TEXT_MOST - 1).replace(/[\uD800-\uDBFF]$/, "").trimEnd()}…` : s);
/**
 * A Class Timing or Class Off announcement, brought to those of the class who connected Telegram, once the answer is on its way. The phone and the
 * email say it too, so when the month is used up it is only left out here. Its words are kept in the class and nowhere else.
 */
export function tellClass(batch: Pick<BatchDoc, "_id" | "name" | "students">, teacher: string, message: string, kind: NewsKind) {
  if (!telegramReady()) return;
  after(async () => {
    try {
      // Like the phone's: nothing that would pull a student away from an exam.
      const all = await TelegramLink.find({ _id: { $in: batch.students } }).lean<TelegramLinkDoc[]>(), busy = await writersAmong(all.map((l) => l._id)), links = all.filter((l) => !busy.has(String(l._id)));
      if (links.length) await sendOut(`${withKind(batch.name, kind)}, from ${teacher}\n\n${fit(message)}`, links, await reserve(links.length), SITE_URL.startsWith("https://") ? { text: "Open class", url: `${SITE_URL}/classes/${String(batch._id)}` } : undefined);
    } catch (e) { console.warn("[telegram]", e instanceof Error ? e.message : e); }
  });
}
