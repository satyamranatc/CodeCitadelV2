import { z } from "zod";
import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { here } from "@/server/battle";
import { newsSince } from "@/server/community";
import { unreadChats } from "@/server/messages";

const query = z.object({ since: z.iso.datetime().optional() });
/** Likes, replies and follows since the last look, for the cards that slide in, anyone asking for a battle, and how many chats have something new. A clock that is wrong can ask for an hour at most. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), { since } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    const [news, battles, mail] = await Promise.all([newsSince(user, since ? new Date(Math.max(+new Date(since), Date.now() - 3600_000)) : new Date()), here(user), unreadChats(user)]);
    return { ...news, battles, mail };
  });
}
