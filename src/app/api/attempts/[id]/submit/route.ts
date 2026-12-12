import { after } from "next/server";
import { api, refuseOtherSites, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { gradePendingCode, submit } from "@/server/exams";
import { pulseSchema } from "../schema";

export const maxDuration = 60;

export async function POST(req: Request, { params }: RouteContext<"/api/attempts/[id]/submit">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser("student");
    const id = zId.parse((await params).id);
    await submit(id, user, pulseSchema.parse(await req.json()));
    after(() => gradePendingCode(id));
    return { ok: true };
  });
}
