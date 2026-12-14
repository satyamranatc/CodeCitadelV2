import { api, refuseOtherSites } from "@/lib/action";
import { careerUser } from "@/server/career/access";
import { leaveInterview } from "@/server/career/interviews";

/** Sent by the browser as the page closes, so it takes nothing but the address. */
export async function POST(req: Request, { params }: RouteContext<"/api/career/interviews/[id]/leave">) {
  return api(async () => {
    refuseOtherSites(req);
    await leaveInterview(await careerUser(), (await params).id);
    return { left: true };
  });
}
