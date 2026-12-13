import { api, refuseOtherSites, UserError } from "@/lib/action";
import { VOICES, type Voice } from "@/lib/career";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { speak } from "@/server/career/speech";

/** A short sample, for choosing who asks the questions. */
export async function GET(req: Request) {
  let audio: ReadableStream | null = null;
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), who = new URL(req.url).searchParams.get("who") ?? "";
    if (!Object.hasOwn(VOICES, who)) throw new UserError("Choose a voice from the list.");
    await rateLimit("voice", user.id, 120, 3600);
    audio = await speak(`Hi, I'm ${VOICES[who as Voice].name}. I'll be your interviewer today. Ready when you are.`, who as Voice);
    if (!audio) throw new UserError("The voice isn't available right now. Your browser will read the questions instead.");
  });
  return audio ? new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=604800, immutable" } }) : refused;
}
