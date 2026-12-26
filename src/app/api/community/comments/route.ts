import { z } from "zod";
import { api, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { commentsOf, onePost, refuseInExam } from "@/server/community";

const query = z.object({ post: zId, before: zId.optional() });

/** The comments before the first one on the screen, with their answers. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), { post, before } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    await refuseInExam(user);
    return (await onePost(post, user)) ? commentsOf(post, user, { before }) : { list: [], more: false, total: 0 };
  });
}
