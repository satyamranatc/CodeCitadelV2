import { forgetOld } from "@/server/ai-memory";
import { deliverDue } from "@/server/announcements";
import { forgetRolls, planToday } from "@/server/auto-roll";
import { closeFinishedExams } from "@/server/exams";
import { endEmpty } from "@/server/live";
import { turnAway } from "@/server/timer";

export const maxDuration = 60;

/** Vercel Cron runs this daily to close exams whose time is over. It also clears AI answers that are too old to be used again, sends an announcement that somehow stayed behind, plans the attendance of the day, and ends live classes that nobody is in. */
export async function GET(req: Request) {
  const no = await turnAway(req, "exams", 6);
  if (no) return no;
  const [closed] = await Promise.all([closeFinishedExams(), forgetOld(), deliverDue(), planToday(), forgetRolls(), endEmpty()]);
  return Response.json({ ok: true, ...closed });
}
