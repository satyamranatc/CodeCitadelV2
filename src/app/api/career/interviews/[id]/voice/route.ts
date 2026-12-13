import { api, refuseOtherSites, UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { interviewFor } from "@/server/career/interviews";
import { speak } from "@/server/career/speech";
export const maxDuration = 30;

/** One question of this interview, read aloud. It takes a number and not text, so it can't be used to say anything else. */
export async function GET(req: Request, { params }: RouteContext<"/api/career/interviews/[id]/voice">) {
  let audio: ReadableStream | null = null;
  const refused = await api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), d = await interviewFor(user, (await params).id), turn = d?.turns[Number(new URL(req.url).searchParams.get("n"))];
    if (!d || !turn) throw new UserError("That question isn't there.");
    await rateLimit("voice", user.id, 120, 3600);
    audio = await speak(turn.question, d.voice);
    if (!audio) throw new UserError("The voice isn't available.");
  });
  // Kept by this browser only, so "say it again" costs nothing.
  return audio ? new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400, immutable" } }) : refused;
}
