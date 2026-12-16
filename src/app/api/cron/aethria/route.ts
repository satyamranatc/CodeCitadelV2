import { timingSafeEqual } from "node:crypto";
import { connectDb } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { aethriaRound } from "@/server/aethria";

/** Feeds, an AI answer and a picture can take most of a minute. */
export const maxDuration = 60;

/** Vercel calls this each morning and evening. With CRON_SECRET set only Vercel can, and without it a stranger can at most bring the next round forward. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET, given = Buffer.from(req.headers.get("authorization") ?? ""), want = Buffer.from(`Bearer ${secret}`);
  if (secret && (given.length !== want.length || !timingSafeEqual(given, want))) return Response.json({ message: "Unauthorized" }, { status: 401 });
  await connectDb();
  if (!(await rateLimit("aethria-round", "all", 3, 3600).then(() => true, () => false))) return Response.json({ ok: true, skipped: true });
  return Response.json({ ok: true, ...(await aethriaRound()) });
}
