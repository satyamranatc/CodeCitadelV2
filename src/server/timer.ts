import "server-only";
import { timingSafeEqual } from "node:crypto";
import { connectDb } from "@/lib/db";
import { fault } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";

/**
 * Lets Vercel's timer in and nobody else. With CRON_SECRET set, only Vercel knows the word. Without it anyone can claim Vercel's name,
 * so then the work runs at most `anHour` times an hour, and the Activity log says what is missing. Gives back the answer for whoever is turned away.
 */
export async function turnAway(req: Request, name: string, anHour: number): Promise<Response | null> {
  const secret = process.env.CRON_SECRET, no = () => Response.json({ message: "Unauthorized" }, { status: 401 });
  if (secret) {
    const given = Buffer.from(req.headers.get("authorization") ?? ""), want = Buffer.from(`Bearer ${secret}`);
    if (given.length !== want.length || !timingSafeEqual(given, want)) return no();
  } else if (process.env.NODE_ENV === "production" && !req.headers.get("user-agent")?.startsWith("vercel-cron/")) return no();
  await connectDb();
  if (secret) return null;
  if (process.env.NODE_ENV === "production") await fault("timer", new Error("CRON_SECRET isn't set in Vercel. Add it, so that nobody else can start the timers."));
  return (await rateLimit(`timer-${name}`, "all", anHour, 3600).then(() => true, () => false)) ? null : Response.json({ ok: true, skipped: true });
}
