import { z } from "zod";
import { api, formOf, refuseOtherSites, UserError, zOptional, zText } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { careerUser } from "@/server/career/access";
import { refuseLocked } from "@/server/unlock";
import { analyseResume } from "@/server/career/resumes";
export const maxDuration = 60;

const schema = z.object({ role: zText(80, "The job you want"), job: zOptional(8000) });
/** Reads a resume and writes the report. The file is read in memory and never stored. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await careerUser(), form = await formOf(req), file = form.get("file"), fields = schema.safeParse({ role: form.get("role") ?? "", job: form.get("job") ?? "" });
    if (!(file instanceof File)) throw new UserError("Choose your resume first.");
    if (!fields.success) throw new UserError(fields.error.issues[0]!.message);
    await refuseLocked(user);
    await rateLimit("resume", user.id, 12, 86_400);
    return { id: await analyseResume(user, file, fields.data.role, fields.data.job) };
  });
}
