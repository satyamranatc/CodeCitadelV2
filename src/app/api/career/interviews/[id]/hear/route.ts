import { api, formOf, refuseOtherSites, UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { interviewFor } from "@/server/career/interviews";
import { hear } from "@/server/career/speech";
export const maxDuration = 60;

/** A recorded answer comes in, and its words go back. While someone is still talking, the part so far comes in too, so they can see it was heard. */
export async function POST(req: Request, { params }: RouteContext<"/api/career/interviews/[id]/hear">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), audio = (await formOf(req)).get("audio"), d = await interviewFor(user, (await params).id);
    if (!d || d.status !== "active") throw new UserError("This interview has ended.");
    if (!(audio instanceof File)) throw new UserError("Nothing was recorded. Try again.");
    await rateLimit("hear", user.id, 240, 3600);
    return hear(user.id, audio, `An interview answer about ${d.role}, ${d.turns.at(-1)!.topic}.`, d.lang ?? "english");
  });
}
