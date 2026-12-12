import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { planView } from "@/server/plan";

/** The open syllabus page asks this every few seconds, so a class that starts or ends shows up by itself. */
export async function GET(_: Request, { params }: RouteContext<"/api/classes/[id]/plan">) {
  return api(async () => {
    const user = await requirePollingUser(), { batch, canTeach } = await classForAction((await params).id, user);
    return planView(batch._id, batch.students, user, canTeach, !canTeach);
  });
}
