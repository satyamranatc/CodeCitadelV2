import { z } from "zod";
import { api, refuseOtherSites, UserError, zId } from "@/lib/action";
import { langOf } from "@/lib/labs";
import { rateLimit } from "@/lib/rate-limit";
import { requirePollingUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { addTime } from "@/server/labs";

const n = (max: number) => z.number().int().min(0).max(max);
const schema = z.object({ lang: z.string().refine((k) => Boolean(langOf(k))), seconds: n(3600), runs: n(200), ok: n(200), lines: n(2000), id: zId.optional() });

/** A plain request instead of a server action, because the browser still finishes it when the page is closed. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser(), t = schema.parse(await req.json());
    await rateLimit("labtime", user.id, 120, 600);
    if (await inExam(user)) throw new UserError("Labs is closed to you until your exam ends.");
    return addTime(user, t);
  });
}
