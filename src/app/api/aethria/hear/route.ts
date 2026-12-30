import { api, formOf, refuseOtherSites, UserError } from "@/lib/action";
import { sceneOf } from "@/lib/companion";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { hear, Unheard } from "@/server/career/speech";
import { inExam } from "@/server/community";
export const maxDuration = 60;

/**
 * What somebody has said to Aethria so far, while they pause. Phones have no words on screen without this, and when nothing more
 * follows, these are the words that get answered. The recording isn't kept.
 */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requireUser();
    if (await inExam(user)) throw new UserError("Aethria is waiting outside until your exam ends.");
    await rateLimit("in-person-hear", user.id, 240, 3600);
    const form = await formOf(req), audio = form.get("audio"), topic = String(form.get("topic") ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!(audio instanceof File)) throw new UserError("Nothing was recorded. Try again.");
    const text = await hear(user.id, audio, sceneOf(topic), form.get("lang") === "hinglish" ? "hinglish" : "english").then((h) => h.text, (e) => { if (e instanceof Unheard) return ""; throw e; });
    return { text };
  });
}
