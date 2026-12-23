import { after } from "next/server";
import { api, refuseOtherSites, UserError } from "@/lib/action";
import { FILE_MAX, FILE_MB } from "@/lib/post-files";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { dropForgotten, keepClassFile } from "@/server/class-files";
import { classForAction } from "@/server/classes";
export const maxDuration = 60;

const side = (v: FormDataEntryValue | null) => Math.min(6000, Math.max(0, Math.round(Number(v)) || 0));
/** Takes one photo or PDF for an announcement, from the class's teacher only. */
export async function POST(req: Request, { params }: RouteContext<"/api/classes/[id]/files">) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requireUser("teacher", "admin"), { batch } = await classForAction((await params).id, user, true);
    if (Number(req.headers.get("content-length") ?? 0) > FILE_MAX + 20_000) throw new UserError(`That file is bigger than ${FILE_MB} MB. Put it on Google Drive and paste its link here.`);
    await rateLimit("class-file", user.id, 60, 3600);
    const form = await req.formData(), file = form.get("file");
    if (!(file instanceof File)) throw new UserError("Choose a photo or a PDF first.");
    const kept = await keepClassFile(batch._id, user.id, Buffer.from(await file.arrayBuffer()), { name: file.name, width: side(form.get("width")), height: side(form.get("height")) });
    after(dropForgotten);
    return kept;
  });
}
