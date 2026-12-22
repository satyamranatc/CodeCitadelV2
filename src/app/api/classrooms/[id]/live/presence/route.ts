import { z } from "zod";
import { api, refuseOtherSites } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { activeSession } from "@/server/live";
import { noteVideo, stillTeaching } from "@/server/live-video";

/** The browser says when a student comes into the video or leaves it, and every few minutes that the teacher is still teaching. */
export async function POST(req: Request, { params }: RouteContext<"/api/classrooms/[id]/live/presence">) {
  return api(async () => {
    refuseOtherSites(req);
    const { event } = z.object({ event: z.enum(["joined", "left", "here"]) }).parse(await req.json());
    const user = await requireUser(), { id } = await params, { canTeach } = await classForAction(id, user);
    await rateLimit("lk-presence", user.id, 60, 300);
    const session = await activeSession(id);
    if (!session) return { live: false };
    if (canTeach) await stillTeaching(session._id);
    else if (event !== "here") await noteVideo(session, user.id, user.name, event === "joined");
    return { live: true };
  });
}
