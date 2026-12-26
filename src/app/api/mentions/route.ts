import { z } from "zod";
import { api, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { suggest } from "@/server/mentions";

const query = z.object({ q: z.string().max(60).default(""), in: zId.optional() });

/** What the list under an @ shows: people, courses, notes and pages that fit what was typed so far. `in` is the class it is written in. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    return { found: await suggest(user, q.q, q.in) };
  });
}
