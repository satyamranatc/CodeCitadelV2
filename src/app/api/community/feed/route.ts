import { z } from "zod";
import { api, zId } from "@/lib/action";
import { KINDS } from "@/lib/post-kinds";
import { PICKS } from "@/lib/picks";
import { REFLECTION_DOMAINS } from "@/lib/reflections";
import { requirePollingUser } from "@/lib/session";
import { feed, refuseInExam } from "@/server/community";

const query = z.object({ tab: z.enum(["all", "ideas", "placement", "teachers", "following", "saved", "photos", "picks", "posts"]).optional(), kind: z.enum([...KINDS, "reflection"]).optional(), tag: z.string().max(30).optional(), by: zId.optional(), group: zId.optional(), company: z.string().max(120).optional(), subject: z.string().max(100).optional(), type: z.enum(PICKS).optional(), domain: z.enum(REFLECTION_DOMAINS).optional(), before: zId });

/** The next page of posts, asked for as the reader nears the end of the last one. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser();
    await refuseInExam(user);
    return feed(user, query.parse(Object.fromEntries(new URL(req.url).searchParams)));
  });
}
