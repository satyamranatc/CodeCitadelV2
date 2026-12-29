import { NextResponse } from "next/server";
import { z } from "zod";
import { refuseOtherSites, SlowDown, zId } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { deed, fault } from "@/lib/log";
import { Batch } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import type { BatchDoc } from "@/lib/types";
import { hourKey, startResumableUpload, unlock, YouTubeError, youtubeReady } from "@/lib/youtube";
import { linkNow } from "@/server/youtube";

const MAX_BYTES = 12 * 1024 * 1024 * 1024; // 12 GB safety cap (YouTube supports up to 256 GB)
const schema = z.object({
  classId: zId,
  title: z.string().trim().min(1).max(100),
  size: z.number().int().min(10_000).max(MAX_BYTES),
  mimeType: z.enum(["video/mp4", "video/webm"]),
});

/**
 * POST /api/integrations/youtube/upload
 * Architect-only: initiates a single-video Unlisted resumable upload on YouTube and returns the
 * capability-scoped session URI so the browser uploads video bytes directly to YouTube
 * (zero video traffic through our backend, zero OAuth tokens exposed to the browser).
 */
export async function POST(req: Request) {
  try {
    refuseOtherSites(req);
    const user = await requireUser("admin");
    await connectDb();
    await rateLimit("youtube-upload", user.id, 30, 3600);

    if (!youtubeReady()) {
      return NextResponse.json({ error: "YouTube is not configured on this server yet.", trouble: "client" }, { status: 503 });
    }
    const link = await linkNow();
    if (!link) {
      return NextResponse.json({ error: "Connect your YouTube channel first on the YouTube page.", trouble: "channel" }, { status: 409 });
    }

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid upload metadata." }, { status: 400 });
    }
    const { classId, title, size, mimeType } = parsed.data;
    const batch = await Batch.findById(classId).select("name section").lean<BatchDoc>();
    if (!batch) {
      return NextResponse.json({ error: "Class not found." }, { status: 404 });
    }

    const origin = req.headers.get("origin")?.trim() || SITE_URL;
    const access = await hourKey(unlock(link.key));
    const description = [
      `Recorded live class for ${batch.name}${batch.section ? ` (${batch.section})` : ""}.`,
      "Uploaded as Unlisted from Code Citadel by The Prime Step.",
    ].join("\n");

    const uploadUrl = await startResumableUpload({
      access,
      title,
      description,
      size,
      mimeType,
      origin,
    });

    await deed(user, `Started Unlisted YouTube upload "${title}" for ${batch.name}`);
    return NextResponse.json({ uploadUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof SlowDown) return NextResponse.json({ error: "Too many uploads right now. Wait a few minutes.", trouble: "slow" }, { status: 429 });
    if (e instanceof ForbiddenError) return NextResponse.json({ error: "Only The Architect can upload recordings to YouTube." }, { status: 403 });
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    if (e instanceof YouTubeError) {
      console.warn("[youtube-upload]", e.message);
      const status = e.why === "quota" ? 429 : e.why === "key" ? 401 : 502;
      return NextResponse.json({ error: troubleMessage(e.why), trouble: e.why }, { status });
    }
    await fault("youtube-upload", e);
    return NextResponse.json({ error: "Could not start YouTube upload right now.", trouble: "google" }, { status: 500 });
  }
}

function troubleMessage(why: string): string {
  switch (why) {
    case "quota":
      return "YouTube’s daily upload limit has been reached. Try again tomorrow.";
    case "key":
      return "Your YouTube connection expired. Reconnect on the YouTube page.";
    case "api":
      return "YouTube Data API v3 is not enabled in your Google Cloud project.";
    case "channel":
      return "No YouTube channel was found on the connected Google account.";
    default:
      return "Google did not start the upload. Try again in a moment.";
  }
}
