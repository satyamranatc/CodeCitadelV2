import { z } from "zod";
import { api, refuseOtherSites, UserError, zId } from "@/lib/action";
import { cached } from "@/lib/cached";
import { dayKey } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { Lab } from "@/lib/models";
import { liveAccess, requireLiveUser } from "@/server/meeting-door";
import { inExam } from "@/server/community";
import { labDays, labFor, labId } from "@/server/labs";
import { activeSession, touch } from "@/server/live";
import { pushCode } from "@/server/live-hub";

/** A guest has no Labs page to find it on again, so their code goes by itself after this long. */
const GUEST_KEEPS_MS = 7 * 86_400_000;
const SIZE = 200_000, OUT = 4000, SAVES_A_MINUTE = 260;
const schema = z.object({
  key: zId, rev: z.number().int().positive().optional(), out: z.string().transform((s) => s.slice(0, OUT)).default(""),
  files: z.array(z.object({ name: z.string().trim().min(1).max(100), content: z.string().max(SIZE) })).min(1).max(20),
});
type Context = RouteContext<"/api/live/[batchId]/code">;
async function coder(params: Context["params"]) {
  const id = (await params).batchId, user = await requireLiveUser(id, true);
  await liveAccess(id, user);
  if ((await cached(`exam:${user.id}`, 15_000, async () => ({ on: await inExam(user) }))).on) throw new UserError("Labs is closed to you until your exam ends.");
  return { user, id };
}

/** This person's own copy of the class lab, or the starting code if they haven't written any. */
export async function GET(_req: Request, { params }: Context) {
  return api(async () => {
    const { user, id } = await coder(params), lab = (await activeSession(id))?.lab;
    if (!lab) throw new UserError("The class lab has closed.");
    const [own, days] = await Promise.all([labFor(user, lab.key), labDays(user.id)]), today = dayKey(new Date());
    return { key: lab.key, files: own?.files ?? langOf(lab.lang)!.files, saved: Boolean(own), today: days.find((d) => d.day === today)?.seconds ?? 0 };
  });
}

/**
 * Saves code as someone types in the class lab, and shows it to whoever may see it. A whole class does
 * this at once, so a save is one write, and everything it has to check comes from memory.
 */
export async function POST(req: Request, { params }: Context) {
  return api(async () => {
    refuseOtherSites(req);
    const { user, id } = await coder(params), { key, files, out, rev } = schema.parse(await req.json());
    const pace = await cached(`livecode:${user.id}`, 60_000, async () => ({ n: 0 }));
    if (++pace.n > SAVES_A_MINUTE) throw new UserError("That's a lot of saving. Wait a minute.");
    if (files.reduce((n, f) => n + f.content.length, 0) > SIZE) throw new UserError("This program is too big to save.");
    let session = await cached(`livelab:${id}`, 5000, () => activeSession(id));
    if (session?.lab?.key !== key) session = await activeSession(id);
    if (session?.lab?.key !== key) throw new UserError("The class lab has closed.");

    const now = new Date(), { lang, task } = session.lab;
    await Lab.updateOne({ _id: labId(user, key) }, { $set: { title: `${session.title.slice(0, 95)} lab`, lang, task, files, out, ...(rev && { rev }), ...(user.guest && { goneAt: new Date(+now + GUEST_KEEPS_MS) }), updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true, timestamps: false });
    pushCode(id, key, { user: user.id, files, out, at: +now, ...(rev && { rev }) });
    // A class that is only coding is still going, so it must not be ended for being idle.
    await cached(`awake:${id}`, 300_000, () => touch(session!._id).exec());
    return { at: +now };
  });
}
