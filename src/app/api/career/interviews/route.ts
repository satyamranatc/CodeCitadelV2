import { z } from "zod";
import { api, refuseOtherSites, UserError, zId, zText } from "@/lib/action";
import { FOCUS, LANGS, LENGTHS, LEVELS, VOICES, type Focus, type Lang, type Level, type Voice } from "@/lib/career";
import { aiDay, rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { refuseLocked } from "@/server/unlock";
import { startInterview } from "@/server/career/interviews";
export const maxDuration = 60;

const one = <T extends string>(from: Record<T, unknown>) => z.enum(Object.keys(from) as [T, ...T[]]);
const schema = z.object({
  role: zText(80, "The job"), focus: one<Focus>(FOCUS), level: one<Level>(LEVELS), lang: one<Lang>(LANGS).default("english"), voice: one<Voice>(VOICES), resume: z.union([z.literal(""), zId]).default(""),
  length: z.number().refine((n) => (LENGTHS as readonly number[]).includes(n)),
});
/** Starts an interview, with its first question ready. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), input = schema.safeParse(await req.json());
    if (!input.success) throw new UserError(input.error.issues[0]!.message);
    if (input.data.lang === "hinglish" && !VOICES[input.data.voice].hindi) throw new UserError("Choose Kavita or Krishna for a Hinglish interview.");
    await refuseLocked(user);
    await rateLimit("interview", user.id, 12, 86_400); await aiDay(user.id, input.data.length + 1);
    return { id: await startInterview(user, input.data) };
  });
}
