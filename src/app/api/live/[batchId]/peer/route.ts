import { z } from "zod";
import { api, refuseOtherSites, UserError } from "@/lib/action";
import { cached } from "@/lib/cached";
import { requirePollingUser } from "@/lib/session";
import { liveAccess } from "@/server/classes";
import { activeSession } from "@/server/live";
import { pushSignal } from "@/server/live-hub";
import { saveSignal } from "@/server/live-peers";

const tab = /^[a-z0-9-]{8,40}$/, person = /^[a-f0-9]{24}\.[a-z0-9-]{8,40}$/;
const schema = z.object({ tab: z.string().regex(tab), to: z.string().regex(person).or(z.literal("*")), kind: z.enum(["host", "offer", "answer"]), sdp: z.string().max(12_000).default("") });

/** Passes an introduction on. The sender's name is filled in here, so nobody can pose as the teacher or as another student. */
export async function POST(req: Request, { params }: RouteContext<"/api/live/[batchId]/peer">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser(), id = (await params).batchId, { canTeach } = await liveAccess(id, user), d = schema.parse(await req.json());
    if (canTeach === (d.kind === "offer")) throw new UserError("Only the teacher's screen can do that.");
    if ((d.kind === "host") !== (d.to === "*")) throw new UserError("That isn't a valid connection.");
    const pace = await cached(`livepeer:${user.id}`, 60_000, async () => ({ n: 0 }));
    if (++pace.n > (canTeach ? 400 : 20)) throw new UserError("Too many tries. Wait a minute.");
    const session = await cached(`livelab:${id}`, 5000, () => activeSession(id));
    if (!session) throw new UserError("The class has ended.");
    const signal = { from: `${user.id}.${d.tab}`, to: d.to, kind: d.kind, sdp: d.sdp, at: Date.now() };
    await saveSignal(session._id, signal);
    pushSignal(id, signal);
    return { ok: true };
  });
}
