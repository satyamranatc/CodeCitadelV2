import { z } from "zod";
import { api, refuseOtherSites, UserError } from "@/lib/action";
import { cached } from "@/lib/cached";
import { VIDEO_TAB } from "@/lib/live-direct";
import { requirePollingUser } from "@/lib/session";
import { liveAccess } from "@/server/classes";
import { inExam } from "@/server/community";
import { activeSession, someoneHere } from "@/server/live";
import { pushSignal } from "@/server/live-hub";
import { saveSignal, signalsFor } from "@/server/live-peers";

const tab = /^[a-z0-9-]{8,40}$/, person = /^[a-f0-9]{24}\.[a-z0-9-]{8,40}$/;
const schema = z.object({ tab: z.string().regex(tab), to: z.string().regex(person).or(z.literal("*")), kind: z.enum(["host", "offer", "answer"]), sdp: z.string().max(20_000).default(""), re: z.string().max(256).optional() });

const sessionOf = (id: string) => cached(`livelab:${id}`, 5000, () => activeSession(id));
/** The same introductions the stream brings, for a video tab whose stream is held back somewhere on the way. */
export async function GET(req: Request, { params }: RouteContext<"/api/live/[batchId]/peer">) {
  return api(async () => {
    const user = await requirePollingUser(), id = (await params).batchId, name = z.string().regex(tab).parse(new URL(req.url).searchParams.get("tab"));
    await liveAccess(id, user);
    if (!name.startsWith(VIDEO_TAB)) throw new UserError("That isn't a valid connection.");
    const session = await sessionOf(id);
    if (session) await someoneHere(session._id);
    return session ? { live: true, signals: await signalsFor(session._id, `${user.id}.${name}`) } : { live: false, signals: [] };
  });
}

/** Passes an introduction on. The sender's name is filled in here, so nobody can pose as the teacher or as another student. */
export async function POST(req: Request, { params }: RouteContext<"/api/live/[batchId]/peer">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser(), id = (await params).batchId, { canTeach } = await liveAccess(id, user), d = schema.parse(await req.json());
    const video = d.tab.startsWith(VIDEO_TAB);
    // In the video a second teacher watches like everybody else, so they may offer too.
    if (canTeach ? d.kind === "offer" && !video : d.kind !== "offer") throw new UserError("Only the teacher's screen can do that.");
    if ((d.kind === "host") !== (d.to === "*")) throw new UserError("That isn't a valid connection.");
    const pace = await cached(`livepeer:${user.id}`, 60_000, async () => ({ n: 0 }));
    if (++pace.n > (canTeach ? 400 : 20)) throw new UserError("Too many tries. Wait a minute.");
    const session = await sessionOf(id);
    if (!session) throw new UserError("The class has ended.");
    if (video && !canTeach && (await inExam(user))) throw new UserError("The live screen opens for you when your exam ends.");
    const signal = { from: `${user.id}.${d.tab}`, to: d.to, kind: d.kind, sdp: d.sdp, at: Date.now(), ...(d.re && { re: d.re }), ...(video && { name: user.name, staff: canTeach }) };
    await saveSignal(session._id, signal);
    pushSignal(id, signal);
    return { ok: true, at: signal.at };
  });
}
