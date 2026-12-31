import { api, refuseOtherSites, UserError } from "@/lib/action";
import { livekitConfigured, livekitUrl, livePass } from "@/lib/livekit";
import { rateLimit } from "@/lib/rate-limit";
import { iceServers } from "@/lib/turn";
import { inExam } from "@/server/community";
import { activeSession } from "@/server/live";
import { placeFor, requireLiveUser } from "@/server/meeting-door";

/** A pass into the video of the class that is live now, for its teacher and its own students, or of the meeting for whoever has its link. The keys never leave the server. */
export async function POST(req: Request, { params }: RouteContext<"/api/classrooms/[id]/live/token">) {
  return api(async () => {
    refuseOtherSites(req);
    const { id } = await params, user = await requireLiveUser(id), { canTeach } = await placeFor(id, user);
    await rateLimit("lk-token", user.id, 30, 300);
    if (await inExam(user)) throw new UserError("The live screen opens for you when your exam ends.");
    const session = await activeSession(id);
    if (!session) throw new UserError("This live class has ended.");
    if (session.direct) return { ice: await iceServers(), name: user.name };
    if (!livekitConfigured()) throw new UserError("Live video isn't set up yet.");
    return { url: livekitUrl(), token: await livePass({ classId: id.toLowerCase(), sessionId: String(session._id), userId: user.id, name: user.name, host: canTeach }) };
  });
}
