import { z } from "zod";
import { api, UserError, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { chatRows, chatWith, messagesShut } from "@/server/messages";

const query = z.object({ with: zId.optional(), after: zId.optional(), before: zId.optional(), list: z.literal("1").optional() });

/** What an open screen asks for every few seconds: anything new in this chat, and now and then the list. It only reads. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    if (await messagesShut(user)) throw new UserError("Messages are closed to you right now.");
    const [chat, rows] = await Promise.all([q.with ? chatWith(user, q.with, q) : null, q.list ? chatRows(user) : null]);
    return { chat, rows };
  });
}
