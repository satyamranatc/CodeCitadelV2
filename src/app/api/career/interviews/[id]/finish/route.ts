import { api, refuseOtherSites } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { finishInterview } from "@/server/career/interviews";
export const maxDuration = 60;

export async function POST(req: Request, { params }: RouteContext<"/api/career/interviews/[id]/finish">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await careerUser();
    await rateLimit("interviewend", user.id, 20, 3600);
    await finishInterview(user, (await params).id);
    return { done: true };
  });
}
