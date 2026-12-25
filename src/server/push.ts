import "server-only";
import { after } from "next/server";
import { AppSession, Browser, Device } from "@/lib/models";
import type { BrowserDoc, DeviceDoc, Id } from "@/lib/types";
import { tellBrowser } from "@/lib/web-push";
import { writersAmong } from "./community";

/**
 * Notifications that reach a phone while the app is closed, and a browser while the site is. Expo carries the phone's to Google
 * and Apple, so nobody here keeps their keys. Private words are never sent this way: a message only says who wrote.
 */
export interface Push {
  title: string; body: string; /** Where a tap goes, as an address on this website. */ href: string;
  /** Which of the phone's own switches it belongs to. */ channel: "reminders" | "messages" | "community";
  /** A newer one with the same tag takes the old one's place, instead of piling up. */ tag?: string;
  /** For browsers: an open page slides this in by itself. */ card?: boolean;
  /** Not to the phone app, where it waits until they open it. */ browserOnly?: boolean;
}
const HOST = "https://exp.host/--/api/v2/push/", MANY = 100;
interface Ticket { status: "ok" | "error"; id?: string; message?: string; details?: { error?: string } }

async function ask<T>(path: string, body: unknown): Promise<T | null> {
  const token = process.env.EXPO_ACCESS_TOKEN;
  const r = await fetch(HOST + path, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  if (!r.ok) { console.warn("[push]", path, r.status); return null; }
  return ((await r.json()) as { data?: T }).data ?? null;
}
const inParts = <T,>(l: T[], n: number) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

/** Expo learns only later that an app was removed, so the last receipt of each phone is read before writing to it again. */
async function stillThere(phones: DeviceDoc[]) {
  const asked = phones.filter((p) => p.receipt); if (!asked.length) return phones;
  const found = Object.assign({}, ...(await Promise.all(inParts(asked, 1000).map((l) => ask<Record<string, Ticket>>("getReceipts", { ids: l.map((p) => p.receipt) }))))) as Record<string, Ticket>;
  const gone = new Set<string>();
  for (const p of asked) { const why = found[p.receipt]?.details?.error; if (why === "DeviceNotRegistered") gone.add(p._id); else if (why) console.warn("[push] receipt", why); }
  if (gone.size) await Device.deleteMany({ _id: { $in: [...gone] } });
  return phones.filter((p) => !gone.has(p._id));
}
/** Which of these people have the app with notifications on, so what a push says needs no email as well. */
export async function withPhone(ids: string[]) {
  const all = await Device.find({ user: { $in: ids } }).select("user session").lean<DeviceDoc[]>(), live = new Set((await AppSession.find({ _id: { $in: all.map((d) => d.session) }, kind: "token", expiresAt: { $gt: new Date() } }).select("_id").lean()).map((s) => s._id));
  return new Set(all.filter((d) => live.has(d.session)).map((d) => String(d.user)));
}
/** A browser nobody opened the site in for this long is let go. An open page says "still here" once a day. */
const BROWSER_MS = 90 * 86_400_000, AT_ONCE = 40;
export async function sendPush(to: (Id | string)[], p: Push) {
  const ids = [...new Set(to.map(String))]; if (!ids.length) return;
  const [phones, browsers] = await Promise.all([p.browserOnly ? [] : Device.find({ user: { $in: ids } }).lean<DeviceDoc[]>(), Browser.find({ user: { $in: ids }, seenAt: { $gt: new Date(Date.now() - BROWSER_MS) } }).lean<BrowserDoc[]>()]); if (!phones.length && !browsers.length) return;
  // A banner over an exam would pull a student away from it. What they missed is in the app when they are done.
  const busy = await writersAmong([...new Set([...phones, ...browsers].map((d) => String(d.user)))]), free = (d: { user: Id }) => !busy.has(String(d.user));
  for (const r of await Promise.allSettled([toPhones(phones.filter(free), p), toBrowsers(browsers.filter(free), p)])) if (r.status === "rejected") console.warn("[push]", r.reason instanceof Error ? r.reason.message : r.reason);
}
async function toBrowsers(all: BrowserDoc[], p: Push) {
  const note = { title: p.title.slice(0, 120), body: p.body.replace(/\s+/g, " ").trim().slice(0, 180), href: p.href, ...(p.tag && { tag: p.tag }), ...(p.channel === "community" && { quiet: true }), ...(p.card && { card: true }) }, gone: string[] = [];
  for (const part of inParts(all, AT_ONCE)) await Promise.all(part.map(async (b) => { if ((await tellBrowser(b._id, b, note)) === "gone") gone.push(b._id); }));
  if (gone.length) await Browser.deleteMany({ _id: { $in: gone } });
}
async function toPhones(all: DeviceDoc[], p: Push) {
  if (!all.length) return;
  // A phone whose sign-in ended, or ran out by itself, gets nothing more.
  const live = new Set((await AppSession.find({ _id: { $in: all.map((d) => d.session) }, kind: "token", expiresAt: { $gt: new Date() } }).select("_id").lean()).map((s) => s._id));
  const phones = await stillThere(all.filter((d) => live.has(d.session)));
  for (const part of inParts(phones, MANY)) {
    const sent = await ask<Ticket[]>("send", part.map((d) => ({ to: d._id, title: p.title.slice(0, 120), body: p.body.replace(/\s+/g, " ").trim().slice(0, 180), data: { href: p.href }, channelId: p.channel, sound: "default", priority: "high", ttl: 3 * 86_400, ...(p.tag && { tag: p.tag, collapseId: p.tag.slice(0, 60) }) })));
    if (!sent) continue;
    const gone = part.filter((_, i) => sent[i]?.details?.error === "DeviceNotRegistered").map((d) => d._id), kept = part.flatMap((d, i) => (sent[i]?.id ? [{ updateOne: { filter: { _id: d._id }, update: { $set: { receipt: sent[i]!.id! } } } }] : []));
    await Promise.all([gone.length && Device.deleteMany({ _id: { $in: gone } }), kept.length && Device.bulkWrite(kept as never)]);
  }
}
/** Sends it once the answer is on its way, so nobody waits for it. A notification that fails never breaks what caused it. */
export function push(to: (Id | string)[] | (() => Promise<(Id | string)[]>), p: Push) {
  after(async () => { try { await sendPush(typeof to === "function" ? await to() : to, p); } catch (e) { console.warn("[push]", e instanceof Error ? e.message : e); } });
}
