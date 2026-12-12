import { api, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { examForStaff } from "@/server/exams";
import { monitorSnapshot } from "@/server/monitor";

export const maxDuration = 60;

export async function GET(_req: Request, { params }: RouteContext<"/api/exams/[id]/monitor">) {
  return api(async () => {
    const user = await requirePollingUser("teacher", "admin");
    return monitorSnapshot(await examForStaff(zId.parse((await params).id), user));
  });
}
