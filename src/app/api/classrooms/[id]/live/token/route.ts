import { api, refuseOtherSites, UserError } from "@/lib/action";
import { livekitConfigured, livekitUrl, livePass } from "@/lib/livekit";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { iceServers } from "@/lib/turn";
import { classForAction } from "@/server/classes";
import { inExam } from "@/server/community";
import { activeSession } from "@/server/live";

/** A pass into the video of the class that is live now, for its teacher and its own students. The keys never leave the server. */
export async function POST(req: Request, { params }: RouteContext<"/api/classrooms/[id]/live/token">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requireUser(), { id } = await params, { batch, canTeach } = await classForAction(id, user);
    await rateLimit("lk-token", user.id, 30, 300);
    if (await inExam(user)) throw new UserError("The live screen opens for you when your exam ends.");
    const session = await activeSession(id);
    if (!session) throw new UserError("This live class has ended.");
    if (session.direct) return { ice: await iceServers(), name: user.name };
    if (!livekitConfigured()) throw new UserError("Live video isn't set up yet.");
    return { url: livekitUrl(), token: await livePass({ classId: String(batch._id), sessionId: String(session._id), userId: user.id, name: user.name, host: canTeach }) };
  });
}
