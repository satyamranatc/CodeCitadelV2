import { z } from "zod";
import { api, UserError, zId } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { chatList, chatStamp, chatWith, followingContacts, messagesShut } from "@/server/messages";

const query = z.object({ with: zId.optional(), after: zId.optional(), before: zId.optional(), list: z.literal("1").optional(), /** The list as this screen last saw it. */ lv: z.string().regex(/^[\w-]{16}$/).optional(), /** The people they follow too. That list hardly changes, so it is asked for rarely. */ people: z.literal("1").optional(), /** The chat as this screen last saw it. */ v: z.string().regex(/^\d{1,15}$/).optional() });

/** What an open screen asks for every few seconds: anything new in this chat, and now and then the list. It only reads. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    // Nearly every look ends here, after one read by id.
    if (q.with && q.v && !q.list && (await chatStamp(user, q.with)) === q.v) return { chat: null, rows: null, following: null };
    // The same for an inbox where nothing has happened.
    const list = q.list ? await chatList(user, q.lv) : null, lv = list?.v;
    if (list && !list.rows && !q.with && !q.people) return { chat: null, rows: null, following: null, lv };
    if (await messagesShut(user)) throw new UserError("Messages are closed to you right now.");
    const [chat, following] = await Promise.all([q.with ? chatWith(user, q.with, q) : null, q.people ? followingContacts(user) : null]);
    return { chat, rows: list?.rows ?? null, following, lv };
  });
}
