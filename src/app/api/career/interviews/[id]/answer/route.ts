import { z } from "zod";
import { api, refuseOtherSites } from "@/lib/action";
import { ANSWER_CHARS, SPEAK_SECONDS } from "@/lib/career";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { answerTurn } from "@/server/career/interviews";
export const maxDuration = 60;

/** An empty answer means "I don't know". */
const schema = z.object({ n: z.number().int().min(0).max(20), text: z.string().trim().max(ANSWER_CHARS), spoken: z.boolean().default(false), seconds: z.number().min(0).max(SPEAK_SECONDS * 10).default(0),
  watch: z.object({ left: z.number().int().min(0).max(200), away: z.number().min(0).max(86_400), seen: z.number().min(0).max(100).nullable(), eyes: z.number().min(0).max(100).nullable(), warned: z.number().int().min(0).max(200).default(0) }).nullish().catch(null) });
export async function POST(req: Request, { params }: RouteContext<"/api/career/interviews/[id]/answer">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), { n, ...said } = schema.parse(await req.json());
    await rateLimit("answer", user.id, 60, 3600);
    return answerTurn(user, (await params).id, n, said);
  });
}
