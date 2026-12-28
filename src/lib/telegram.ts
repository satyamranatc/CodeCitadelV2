import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Telegram's free bot. A bot can't write to a phone number: each person opens the bot once and presses Start, and only
 * then may it write to them. So nobody gets a message they didn't ask for. It never sees a phone number either, until somebody taps Share my number.
 */
const token = () => process.env.TELEGRAM_BOT_TOKEN ?? "", bot = () => (process.env.TELEGRAM_BOT_NAME ?? "").replace(/^@/, "");
/** Every bot's username ends in "bot". Any other name is somebody else's page, and Connect would send people there. */
export const telegramReady = () => Boolean(token() && /bot$/i.test(bot()));
/** Messages in a month, counted once for each person. The office's own limit: Telegram itself asks for no money. */
export const MONTH_MOST = 10_000;
export const TEXT_MOST = 3500;

const sign = (what: string) => createHmac("sha256", token()).update(what).digest();
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
/** Telegram sends this back with everything it tells us, so nobody else can pretend to be Telegram. */
export const hookSecret = () => sign("telegram-webhook").toString("hex");
export const fromTelegram = (given: string | null) => Boolean(token()) && same(Buffer.from(given ?? ""), Buffer.from(hookSecret()));

const LINK_MS = 6 * 3600_000, ID = 12, UNTIL = 4, STAMP = 16;
/** The address that joins one account to whoever opens it. Signed and short-lived, so nothing has to be stored and nobody can write one for somebody else. */
export function connectUrl(user: string, now = Date.now()) {
  const head = Buffer.alloc(ID + UNTIL); head.write(user, 0, ID, "hex"); head.writeUInt32BE(Math.floor((now + LINK_MS) / 1000), ID);
  return `https://t.me/${bot()}?start=${Buffer.concat([head, sign(`connect:${head.toString("hex")}`).subarray(0, STAMP)]).toString("base64url")}`;
}
/** Whose link this is, or null when it is old or not ours. */
export function readConnect(code: string, now = Date.now()) {
  const all = Buffer.from(code, "base64url"); if (!token() || all.length !== ID + UNTIL + STAMP) return null;
  const head = all.subarray(0, ID + UNTIL);
  return same(all.subarray(ID + UNTIL), sign(`connect:${head.toString("hex")}`).subarray(0, STAMP)) && head.readUInt32BE(ID) * 1000 > now ? head.toString("hex", 0, ID) : null;
}

export type Sent = "sent" | "gone" | "failed";
/** One button under a message. Telegram refuses the whole message if its address isn't https. */
export interface Button { text: string; url: string }
/** The button with which Telegram hands over somebody's own number, after asking them first. It works in a private chat only. NO_KEYS takes it away again. */
export const SHARE_NUMBER = { keyboard: [[{ text: "Share my number", request_contact: true }]], resize_keyboard: true, one_time_keyboard: true }, NO_KEYS = { remove_keyboard: true };
export type Under = Button | typeof SHARE_NUMBER | typeof NO_KEYS;
const nap = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** "gone" means this person has blocked the bot or deleted their account. The address holds our key, so an error is never written down whole. */
export async function tell(chat: string, text: string, under?: Under, again = true): Promise<Sent> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token()}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chat, text, ...(under && { reply_markup: "url" in under ? { inline_keyboard: [[under]] } : under }) }), signal: AbortSignal.timeout(10_000) });
    if (r.ok) return "sent";
    const said = (await r.json().catch(() => ({}))) as { description?: string; parameters?: { retry_after?: number } }, wait = said.parameters?.retry_after ?? 0;
    if (r.status === 429 && again && wait <= 10) { await nap(wait * 1000 + 200); return tell(chat, text, under, false); }
    if (r.status === 403 || /chat not found/i.test(said.description ?? "")) return "gone";
    console.warn("[telegram]", r.status, said.description ?? "");
  } catch (e) { console.warn("[telegram]", e instanceof Error ? e.name : "failed"); }
  return "failed";
}
/** Telegram takes about 30 messages a second from one bot. */
const AT_ONCE = 25, SECOND = 1100;
export async function tellAll<T extends { chat: string }>(to: T[], text: string, under?: Under) {
  const out: { to: T; how: Sent }[] = [];
  for (let i = 0; i < to.length; i += AT_ONCE) {
    const began = Date.now(); out.push(...await Promise.all(to.slice(i, i + AT_ONCE).map(async (one) => ({ to: one, how: await tell(one.chat, text, under) }))));
    if (i + AT_ONCE < to.length) await nap(Math.max(0, SECOND - (Date.now() - began)));
  }
  return out;
}
