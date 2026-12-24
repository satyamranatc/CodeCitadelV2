import { z } from "zod";
import { api, refuseOtherSites, UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { sound, speak } from "@/server/career/speech";
import { inExam } from "@/server/community";

const schema = z.object({ text: z.string().trim().min(1).max(700) });

/** Aethria's voice. When it can't be had, the browser's own voice reads the words. */
export async function POST(req: Request) {
  let audio: Uint8Array<ArrayBuffer> | null = null;
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await requireUser();
    if (await inExam(user)) throw new UserError("Aethria is waiting outside until your exam ends.");
    await rateLimit("in-person-voice", user.id, 170, 86_400);
    const { text } = schema.parse(await req.json());
    audio = await speak(text, "kavita", /[ऀ-ॿ]/.test(text) ? "hinglish" : "english");
    if (!audio) throw new UserError("Voice unavailable right now.");
  });
  return audio ? sound(req, audio, 0) : refused;
}
