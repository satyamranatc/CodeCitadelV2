import { after } from "next/server";
import { api, refuseOtherSites, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { pulse } from "@/server/exams";
import { finishExam } from "@/server/feedback";
import { pulseSchema } from "../schema";

export async function POST(req: Request, { params }: RouteContext<"/api/attempts/[id]/pulse">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser("student", "fellowship");
    const id = zId.parse((await params).id);
    const result = await pulse(id, user, pulseSchema.parse(await req.json()));
    if (result.state === "submitted") after(() => finishExam(id));
    return result;
  });
}
