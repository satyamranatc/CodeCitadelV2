import "server-only";
import { UserError } from "@/lib/action";
import { dayKey } from "@/lib/format";
import { Batch, TelegramLink, TelegramSend, TelegramUse, User } from "@/lib/models";
import { MONTH_MOST, readConnect, tell, tellAll } from "@/lib/telegram";
import type { BatchDoc, TelegramLinkDoc, TelegramSendDoc } from "@/lib/types";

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
    return tell(chat, `Hi ${user.name.split(" ")[0]}! You're connected. News from The Prime Step will reach you here. Send /stop whenever you want it to end.`);
  }
  if (code) return tell(chat, "This link is too old. Open Settings on CodeCitadel and press Connect Telegram again.");
  if (await TelegramLink.exists({ chat })) return tell(chat, "You're connected. Nobody reads replies here, so please write to your teacher on CodeCitadel. Send /stop to stop these messages.");
  return tell(chat, "To get news from your classes here, open Settings on CodeCitadel and press Connect Telegram.");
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
  throw new UserError(`This needs ${n} messages, and ${left} of this month's ${MONTH_MOST} are left. Choose one class, or wait for next month.`);
}
export async function deliver(send: TelegramSendDoc["_id"], text: string, links: TelegramLinkDoc[], from: string) {
  const all = await tellAll(links, text), gone = all.filter((x) => x.how === "gone").map((x) => ({ _id: x.to._id, chat: x.to.chat })), sent = all.filter((x) => x.how === "sent").length;
  // Only if it is still that chat: they may have connected again meanwhile.
  if (gone.length) await TelegramLink.deleteMany({ $or: gone });
  await Promise.all([TelegramSend.updateOne({ _id: send }, { $set: { sent, done: true } }), sent < all.length && TelegramUse.updateOne({ _id: from }, { $inc: { used: sent - all.length } })]);
}
