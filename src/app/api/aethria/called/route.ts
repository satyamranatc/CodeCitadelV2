import { z } from "zod";
import { api, zId } from "@/lib/action";
import { ChatMessage, Comment, Reply } from "@/lib/models";
import { requirePollingUser } from "@/lib/session";
import { ensureAethria } from "@/server/aethria";
import { classForAction } from "@/server/classes";
import { commentsOf, onePost, refuseInExam } from "@/server/community";
import { chatOf } from "@/server/messages";

const query = z.object({ in: z.enum(["post", "class", "chat"]), /** The post, the class, or the person on the other side of the chat. */ id: zId, /** How many seconds ago she was called. The clocks of two computers never agree, so no time is sent. */ s: z.coerce.number().min(0).max(300), /** The first comment on that page, so it gets back just what it shows. */ from: zId.optional() });

/** Has Aethria answered yet? Asked every few seconds by the page of whoever called her, while she stands there thinking. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), { in: where, id, s, from } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    const author = await ensureAethria(), createdAt = { $gt: new Date(Date.now() - (s + 2) * 1000) };
    if (where === "chat") return { answered: Boolean(await ChatMessage.exists({ chat: chatOf(user.id, id), from: author, createdAt })) };
    if (where === "class") {
      const { canTeach } = await classForAction(id, user);
      return { answered: Boolean(await Comment.exists({ batch: id, author, createdAt, ...(!canTeach && { privateFor: { $in: [null, user.id] } }) })) };
    }
    await refuseInExam(user);
    if (!(await Reply.exists({ post: id, author, createdAt })) || !(await onePost(id, user))) return { answered: false };
    return { answered: true, replies: (await commentsOf(id, user, { from })).list };
  });
}
