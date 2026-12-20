import { z } from "zod";
import { api, refuseOtherSites, zId } from "@/lib/action";
import { PIECE } from "@/lib/recording";
import { rateLimit } from "@/lib/rate-limit";
import { requirePollingUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { addWatch } from "@/server/recordings";

const LONGEST = 12 * 3600;
const schema = z.object({ recording: zId, pieces: z.array(z.number().int().min(0).max(LONGEST / PIECE)).max(60), length: z.number().positive().max(LONGEST), place: z.number().min(0).max(LONGEST) });
/** The player reports here while a recording plays, and once more when the page is left. */
export async function POST(req: Request, { params }: RouteContext<"/api/classes/[id]/watched">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser("student"), { id } = await params, { recording, ...w } = schema.parse(await req.json());
    await rateLimit("watched", user.id, 120, 600);
    await classForAction(id, user);
    return addWatch(id, recording, user.id, w);
  });
}
