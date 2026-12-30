import { api, formOf, refuseOtherSites, UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { hear, Unheard } from "@/server/career/speech";
import { inExam } from "@/server/community";
export const maxDuration = 60;

/** Turns what the student said into words. Empty words mean that nobody could be heard, and they are asked again. The recording isn't kept. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requireUser();
    if (await inExam(user)) throw new UserError("The coach is closed to you until your exam ends.");
    await rateLimit("comm-hear", user.id, 300, 3600);
    const form = await formOf(req), audio = form.get("audio"), topic = String(form.get("topic") ?? "").replace(/\s+/g, " ").slice(0, 200).replace(/[\s.?!]+$/, "").trim();
    if (!(audio instanceof File)) throw new UserError("Nothing was recorded. Try again.");
    const text = await hear(user.id, audio, `A student talks with a coach about ${topic || "their day"}.`, form.get("lang") === "hinglish" ? "hinglish" : "english").then((h) => h.text, (e) => { if (e instanceof Unheard) return ""; throw e; });
    return { text };
  });
}
