import { z } from "zod";
import { api, UserError, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { BATTLERS, battleView } from "@/server/battle";

const query = z.object({ v: z.coerce.number().int().min(0).optional() });
/** The race as it stands. When nothing has changed it is one read and an empty answer. */
export async function GET(req: Request, { params }: RouteContext<"/api/battles/[id]">) {
  return api(async () => {
    const user = await requirePollingUser(...BATTLERS), { v } = query.parse(Object.fromEntries(new URL(req.url).searchParams)), view = await battleView(user, zId.parse((await params).id), v);
    if (!view) throw new UserError("That battle isn't there any more.");
    return { battle: view === "same" ? null : view };
  });
}
