import { z } from "zod";
import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { sweep } from "@/server/announcements";
import { sweepRolls } from "@/server/auto-roll";
import { here } from "@/server/battle";
import { classNews } from "@/server/class-news";
import { newsSince } from "@/server/community";
import { unreadChats } from "@/server/messages";

import { rollsFor } from "@/server/roll";
const query = z.object({ since: z.iso.datetime().optional() });
/** Likes, replies, follows and class announcements since the last look, for the cards that slide in, anyone asking for a battle, a teacher taking attendance, and how many chats have something new. A clock that is wrong can ask for an hour at most. */
export async function GET(req: Request) {
  return api(async () => {
    const user = await requirePollingUser(), { since } = query.parse(Object.fromEntries(new URL(req.url).searchParams)), from = since ? new Date(Math.max(+new Date(since), Date.now() - 3600_000)) : undefined;
    const [news, battles, mail, classes, roll] = await Promise.all([newsSince(user, from ?? new Date()), here(user), unreadChats(user), classNews(user, from), rollsFor(user)]);
    sweep(); sweepRolls();
    return { ...news, battles, mail, classes, roll };
  });
}
