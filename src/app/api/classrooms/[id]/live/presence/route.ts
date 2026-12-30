import { z } from "zod";
import { api, refuseOtherSites } from "@/lib/action";
import { JOIN_STEPS } from "@/lib/live-direct";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { activeSession, someoneHere } from "@/server/live";
import { noteSlow, noteVideo, stillTeaching } from "@/server/live-video";

const body = z.object({ event: z.enum(["joined", "left", "here", "slow"]), step: z.enum(JOIN_STEPS).optional(), tries: z.number().int().min(0).max(1000).default(0), secs: z.number().int().min(0).max(86_400).default(0), inside: z.boolean().default(false) });

/** The browser says when a student comes into the video or leaves it, and every few minutes that the teacher is still teaching. */
export async function POST(req: Request, { params }: RouteContext<"/api/classrooms/[id]/live/presence">) {
  return api(async () => {
    refuseOtherSites(req);
    const { event, step, tries, secs, inside } = body.parse(await req.json());
    const user = await requireUser(), { id } = await params, { canTeach } = await classForAction(id, user);
    await rateLimit("lk-presence", user.id, 60, 300);
    if (event === "slow") { if (step) await noteSlow({ step, tries, secs, inside, teacher: canTeach, agent: req.headers.get("user-agent") ?? "" }); return { live: true }; }
    const session = await activeSession(id);
    if (!session) return { live: false };
    if (event !== "left") await someoneHere(session._id);
    if (canTeach) await stillTeaching(session._id);
    else if (event !== "here") await noteVideo(session, user.id, user.name, event === "joined");
    return { live: true };
  });
}
