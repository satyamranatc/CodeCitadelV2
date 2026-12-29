import "server-only";
import { connectDb } from "@/lib/db";
import { YouTubeLink } from "@/lib/models";
import type { YouTubeLinkDoc } from "@/lib/types";
import { type Channel, channelOf, hourKey, lock, type Trouble, unlock, YouTubeError } from "@/lib/youtube";

/** There is one channel for the whole institute, so there is one row. */
const ONE = "main";
export const linkNow = async () => { await connectDb(); return YouTubeLink.findById(ONE).lean<YouTubeLinkDoc>(); };
export async function keepLink(lasting: string, c: Channel) {
  await connectDb();
  await YouTubeLink.updateOne({ _id: ONE }, { $set: { key: lock(lasting), channel: c.id, title: c.title, at: new Date() } }, { upsert: true });
}
/** Asks YouTube itself, so "connected" means that it works now and not that it once did. */
export async function channelNow(link: YouTubeLinkDoc): Promise<{ channel: Channel } | { trouble: Trouble }> {
  try { return { channel: await channelOf(await hourKey(unlock(link.key))) }; }
  catch (e) { if (e instanceof YouTubeError) { console.warn("[youtube]", e.message); return { trouble: e.why }; } throw e; }
}
export const dropLink = async () => { await YouTubeLink.deleteOne({ _id: ONE }); };
