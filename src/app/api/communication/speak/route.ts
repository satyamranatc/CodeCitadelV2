import { z } from "zod";
import { api, refuseOtherSites, UserError } from "@/lib/action";
import { VOICES, type Lang, type Voice } from "@/lib/career";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { sound, speak } from "@/server/career/speech";

const schema = z.object({
  text: z.string().trim().min(1).max(700),
  voice: z.enum(["skylar", "kavita", "krishna"]).default("kavita"),
  lang: z.enum(["english", "hinglish"]).default("english"),
});

/** Speaks the communication coach's reply aloud in the chosen voice. */
export async function POST(req: Request) {
  let audio: Uint8Array<ArrayBuffer> | null = null;
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await requireUser();
    if (await inExam(user)) throw new UserError("The coach is closed to you until your exam ends.");
    await rateLimit("comm-voice", user.id, 180, 3600);
    const { text, voice, lang } = schema.parse(await req.json());
    if (!Object.hasOwn(VOICES, voice)) throw new UserError("Choose a valid voice.");
    audio = await speak(text, voice as Voice, lang as Lang);
    if (!audio) throw new UserError("Voice unavailable right now.");
  });
  return audio ? sound(req, audio, 0) : refused;
}
