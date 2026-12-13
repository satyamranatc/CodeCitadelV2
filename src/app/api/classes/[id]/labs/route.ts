import { api, UserError } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { liveLab } from "@/server/class-labs";
import { classForAction } from "@/server/classes";

/** The teacher's live lab screen asks this every few seconds to show each student's code as they type. */
export async function GET(_: Request, { params }: RouteContext<"/api/classes/[id]/labs">) {
  return api(async () => {
    const user = await requirePollingUser(), { batch, canTeach } = await classForAction((await params).id, user);
    if (!canTeach) throw new UserError("Only the class teacher can see students' code.");
    return liveLab(batch);
  });
}
