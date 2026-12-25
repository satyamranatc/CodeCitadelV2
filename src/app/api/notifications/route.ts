import { z } from "zod";
import { api, refuseOtherSites } from "@/lib/action";
import { Browser } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { requirePollingUser } from "@/lib/session";
import { areKeys, isCarrier } from "@/lib/web-push";

const zKeys = z.object({ p256dh: z.string().max(120), auth: z.string().max(40) }).refine(areKeys, "This browser can't get notifications.");
const zBrowser = z.discriminatedUnion("on", [
  z.object({ on: z.literal(true), endpoint: z.string().max(1000).refine(isCarrier, "This browser can't get notifications."), keys: zKeys }),
  z.object({ on: z.literal(false), endpoint: z.string().max(1000) }),
]);
/** Turns notifications on or off for one browser. It belongs to whoever turned it on last, so the next person at a shared computer never gets someone else's. */
export async function POST(req: Request) {
  return api(async () => {
    refuseOtherSites(req);
    const user = await requirePollingUser(), b = zBrowser.parse(await req.json());
    if (!b.on) { await Browser.deleteOne({ _id: b.endpoint, user: user.id }); return { ok: true }; }
    await rateLimit("browser", user.id, 30, 3600);
    await Browser.updateOne({ _id: b.endpoint }, { $set: { user: user.id, ...b.keys, seenAt: new Date() } }, { upsert: true });
    // Ten each is plenty. The ones unused for longest make room.
    const old = await Browser.find({ user: user.id }).sort({ seenAt: -1 }).skip(10).select("_id").lean(); if (old.length) await Browser.deleteMany({ _id: { $in: old.map((d) => d._id) } });
    return { ok: true };
  });
}
