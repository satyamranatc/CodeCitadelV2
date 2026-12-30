import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { liveAccess } from "@/server/classes";
import { isIn, loadLive, someoneHere, viewLive } from "@/server/live";
import { labCodes } from "@/server/live-lab";

/** One look at the class: after an action, while waiting for it to start, or when streaming is blocked. `?lab=1` adds the code in the class lab. */
export async function GET(req: Request, { params }: RouteContext<"/api/live/[batchId]">) {
  return api(async () => {
    const user = await requirePollingUser(), id = (await params).batchId;
    const { canTeach } = await liveAccess(id, user), data = await loadLive(id), state = viewLive(data, user.id, canTeach), lab = data?.session.lab;
    if (data && isIn(data, user.id, canTeach)) await someoneHere(data.session._id);
    return lab && new URL(req.url).searchParams.has("lab") ? { ...state, shared: { key: lab.key, codes: await labCodes(data, canTeach) } } : state;
  });
}
