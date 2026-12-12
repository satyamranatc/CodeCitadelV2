import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { liveAccess } from "@/server/classes";
import { liveState } from "@/server/live";

/** One look at the class: after an action, while waiting for it to start, or when streaming is blocked. */
export async function GET(_req: Request, { params }: RouteContext<"/api/live/[batchId]">) {
  return api(async () => {
    const user = await requirePollingUser(), id = (await params).batchId;
    const { canTeach } = await liveAccess(id, user);
    return liveState(id, user.id, canTeach);
  });
}
