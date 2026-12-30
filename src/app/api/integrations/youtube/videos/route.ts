import { z } from "zod";
import { SlowDown } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { fault } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { hourKey, unlock, videosNow, YouTubeError, youtubeReady } from "@/lib/youtube";
import { linkNow } from "@/server/youtube";

const ids = z.array(z.string().regex(/^[\w-]{6,20}$/)).min(1).max(50);
const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * GET /api/integrations/youtube/videos?ids=a,b
 * Architect only. Whether YouTube has finished with uploaded recordings. The computer that made them keeps each file until the answer is
 * "ready", so anything that goes wrong here only means that a file stays a little longer.
 */
export async function GET(req: Request) {
  try {
    const user = await requireUser("admin"), asked = ids.safeParse([...new Set((new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean))]);
    if (!asked.success) return answer({ error: "Invalid request." }, 400);
    await connectDb(); await rateLimit("youtube-videos", user.id, 120, 3600);
    const link = youtubeReady() ? await linkNow() : null;
    if (!link) return answer({ error: "YouTube isn’t connected, so it couldn’t be asked.", trouble: "channel" }, 409);
    return answer({ videos: await videosNow(await hourKey(unlock(link.key)), asked.data) });
  } catch (e) {
    if (e instanceof SlowDown) return answer({ error: e.message, trouble: "slow" }, 429);
    if (e instanceof AuthError) return answer({ error: e.message }, e instanceof ForbiddenError ? 403 : 401);
    if (e instanceof YouTubeError) { console.warn("[youtube-videos]", e.message); return answer({ error: e.why === "key" ? "Your YouTube connection expired. Connect it again on the YouTube page." : "YouTube couldn’t be asked just now.", trouble: e.why }, e.why === "key" ? 409 : 502); }
    await fault("youtube-videos", e); return answer({ error: "YouTube couldn’t be asked just now.", trouble: "google" }, 500);
  }
}
