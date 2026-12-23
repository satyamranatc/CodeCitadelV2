import { z } from "zod";
import { api, refuseOtherSites } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { seen } from "@/server/presence";

const body = z.object({ path: z.string().startsWith("/").max(400) });
/** "I'm here, on this page." Only The Architect ever reads it. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser(), { path } = body.parse(await req.json());
    await seen(user.id, path); return {};
  });
}
