import { z } from "zod";
import { api, refuseOtherSites } from "@/lib/action";
import { notesFor } from "@/lib/notes";
import { rateLimit } from "@/lib/rate-limit";
import { requirePollingUser } from "@/lib/session";
import { addReading } from "@/server/reading";

/** "python/loops" for the public notes, "class/<id>" for a class's own. Only pages that exist are kept. */
const real = (p: string) => { const [a, b] = p.split("/"); return a === "class" ? /^[0-9a-f]{24}$/.test(b ?? "") : Boolean(notesFor(a!)?.chapters.some((c) => c.slug === b)); };
const schema = z.object({ page: z.string().max(120).regex(/^[\w-]+\/[\w-]+$/).refine(real), seconds: z.number().int().min(1).max(120) });
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser(), t = schema.parse(await req.json());
    await rateLimit("readtime", user.id, 120, 600);
    await addReading(user.id, t.page, t.seconds);
    return { ok: true };
  });
}
