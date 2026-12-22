import { timingSafeEqual } from "node:crypto";
import { closeFinishedExams } from "@/server/exams";

export const maxDuration = 60;

/** Vercel Cron runs this daily to close exams whose time is over. It never deletes anything. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET, given = Buffer.from(req.headers.get("authorization") ?? ""), want = Buffer.from(`Bearer ${secret}`);
  if (secret && (given.length !== want.length || !timingSafeEqual(given, want))) return Response.json({ message: "Unauthorized" }, { status: 401 });
  if (!secret && process.env.NODE_ENV === "production" && !req.headers.get("user-agent")?.startsWith("vercel-cron/")) return Response.json({ message: "Unauthorized" }, { status: 401 });
  return Response.json({ ok: true, ...(await closeFinishedExams()) });
}
