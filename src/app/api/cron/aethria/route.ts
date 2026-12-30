import { rateLimit } from "@/lib/rate-limit";
import { aethriaRound } from "@/server/aethria";
import { dropOldChatPhotos } from "@/server/chat-photos";
import { dropExpiredChats } from "@/server/messages";
import { turnAway } from "@/server/timer";
import { dropOldVideos } from "@/server/videos";

/** Feeds, an AI answer and a picture can take most of a minute. */
export const maxDuration = 60;

/** Vercel calls this each morning and evening. With CRON_SECRET set only Vercel can. Without it, three rounds an hour is the most anyone can start. */
export async function GET(req: Request) {
  const no = await turnAway(req, "aethria", 3);
  if (no) return no;
  if (!(await rateLimit("aethria-round", "all", 3, 3600).then(() => true, () => false))) return Response.json({ ok: true, skipped: true });
  const [round] = await Promise.all([aethriaRound(), dropOldVideos().catch((err: Error) => console.warn("[video]", err.message)), dropExpiredChats(true).catch((err: Error) => console.warn("[chat ttl]", err.message)), dropOldChatPhotos().catch((err: Error) => console.warn("[chat photo]", err.message))]);
  return Response.json({ ok: true, ...round });
}
