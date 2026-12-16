import { api, refuseOtherSites, UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { hear } from "@/server/career/speech";
import { inExam } from "@/server/community";
export const maxDuration = 60;

/** Turns what the student said into words, for browsers without their own speech service. The recording isn't kept. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requireUser();
    if (await inExam(user)) throw new UserError("The coach is closed to you until your exam ends.");
    await rateLimit("comm-hear", user.id, 120, 3600);
    const form = await req.formData(), audio = form.get("audio");
    if (!(audio instanceof File)) throw new UserError("Nothing was recorded. Try again.");
    return { text: (await hear(audio, String(form.get("topic") ?? "").replace(/\s+/g, " ").slice(0, 200), form.get("lang") === "hinglish" ? "hinglish" : "english")).text };
  });
}
