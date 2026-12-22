import { api, UserError } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { BATTLERS, lobby } from "@/server/battle";
import { inExam } from "@/server/community";

/** What the lobby asks for every few seconds: who is here, and who has asked for a battle. */
export async function GET() {
  return api(async () => {
    const user = await requirePollingUser(...BATTLERS);
    if (await inExam(user)) throw new UserError("Battles are closed to you until your exam ends.");
    return lobby(user);
  });
}
