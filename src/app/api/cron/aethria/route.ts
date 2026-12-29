import { timingSafeEqual } from "node:crypto";
import { connectDb } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { aethriaRound } from "@/server/aethria";
import { dropOldChatPhotos } from "@/server/chat-photos";
import { dropExpiredChats } from "@/server/messages";
import { dropOldVideos } from "@/server/videos";

/** Feeds, an AI answer and a picture can take most of a minute. */
export const maxDuration = 60;

/** Vercel calls this each morning and evening. With CRON_SECRET set only Vercel can. Without it, three rounds an hour is the most anyone can start. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET, given = Buffer.from(req.headers.get("authorization") ?? ""), want = Buffer.from(`Bearer ${secret}`);
  if (secret && (given.length !== want.length || !timingSafeEqual(given, want))) return Response.json({ message: "Unauthorized" }, { status: 401 });
  // Without a secret this only stops passers-by: anyone can claim this name. Set CRON_SECRET in Vercel to close it properly.
  if (!secret && process.env.NODE_ENV === "production" && !req.headers.get("user-agent")?.startsWith("vercel-cron/")) return Response.json({ message: "Unauthorized" }, { status: 401 });
  await connectDb();
  if (!(await rateLimit("aethria-round", "all", 3, 3600).then(() => true, () => false))) return Response.json({ ok: true, skipped: true });
  const [round] = await Promise.all([aethriaRound(), dropOldVideos().catch((err: Error) => console.warn("[video]", err.message)), dropExpiredChats(true).catch((err: Error) => console.warn("[chat ttl]", err.message)), dropOldChatPhotos().catch((err: Error) => console.warn("[chat photo]", err.message))]);
  return Response.json({ ok: true, ...round });
}
