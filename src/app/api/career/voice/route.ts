import { api, refuseOtherSites, UserError } from "@/lib/action";
import { VOICES, type Voice } from "@/lib/career";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { sound, speak } from "@/server/career/speech";

/** A short sample, for choosing who asks the questions. */
export async function GET(req: Request) {
  let audio: Uint8Array<ArrayBuffer> | null = null;
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), ask = new URL(req.url).searchParams, who = ask.get("who") ?? "", hindi = ask.get("lang") === "hinglish";
    if (!Object.hasOwn(VOICES, who)) throw new UserError("Choose a voice from the list.");
    await rateLimit("voice", user.id, 120, 3600);
    const { name, she } = VOICES[who as Voice];
    audio = await speak(hindi ? `Hi, मैं ${name} हूँ. आज का interview मैं ${she ? "लूँगी" : "लूँगा"}. आराम से बैठिए, शुरू करते हैं.` : `Hi, I'm ${name}. I'll be your interviewer today. Ready when you are.`, who as Voice, hindi ? "hinglish" : "english");
    if (!audio) throw new UserError("The voice isn't available right now. Your browser will read the questions instead.");
  });
  return audio ? sound(req, audio, 604800) : refused;
}
