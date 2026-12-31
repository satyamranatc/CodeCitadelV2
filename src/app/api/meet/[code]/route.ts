import { api } from "@/lib/action";
import { cached } from "@/lib/cached";
import { meetingBy, meetingLive } from "@/server/meetings";

/** Only whether the meeting behind this link has started. Everybody who waits for it asks every few seconds. */
export async function GET(_req: Request, { params }: RouteContext<"/api/meet/[code]">) {
  return api(async () => {
    const { code } = await params, m = await cached(`meet:${code.slice(0, 40)}`, 20_000, async () => { const found = await meetingBy(code); return { id: found ? String(found._id) : "" }; });
    return { there: Boolean(m.id), live: m.id ? await meetingLive(m.id) : false };
  });
}
