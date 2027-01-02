import { after } from "next/server";
import { api, formOf, refuseOtherSites, UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { requirePermission } from "@/lib/session";
import { dropUnused, keepBulletinPhoto } from "@/server/bulletins";
export const maxDuration = 60;

const side = (v: FormDataEntryValue | null) => Math.min(6000, Math.max(1, Math.round(Number(v)) || 1));
/** Takes one photo for an announcement to all students, from somebody who may write one. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePermission("announcements:institute");
    if (Number(req.headers.get("content-length") ?? 0) > 2_000_000) throw new UserError("That photo is too large. Try a smaller one.");
    await rateLimit("bulletin-photo", user.id, 40, 3600);
    const form = await formOf(req), file = form.get("file");
    if (!(file instanceof File)) throw new UserError("Choose a photo first.");
    const kept = await keepBulletinPhoto(user.id, Buffer.from(await file.arrayBuffer()), { width: side(form.get("width")), height: side(form.get("height")) });
    after(dropUnused);
    return kept;
  });
}
