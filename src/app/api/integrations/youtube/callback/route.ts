import { type NextRequest, NextResponse } from "next/server";
import { deed, fault } from "@/lib/log";
import { AuthError, requireUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import { channelOf, proofOf, trade, YOUTUBE_PATH, YouTubeError, youtubeReady } from "@/lib/youtube";
import { keepLink } from "@/server/youtube";

/** Google sends The Architect back here with its answer. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, to = new URL("/admin/youtube", SITE_URL);
  try {
    const user = await requireUser("admin");
    const proof = youtubeReady() ? proofOf(req.cookies.get("cc_youtube")?.value, q.get("state")) : null; if (!proof) throw new YouTubeError("old");
    if (q.get("error")) throw new YouTubeError(q.get("error") === "access_denied" ? "denied" : "google", q.get("error")!.slice(0, 60));
    const { lasting, access } = await trade(q.get("code") ?? "", proof).catch((e) => { throw e instanceof YouTubeError && e.why === "key" ? new YouTubeError("old") : e; });
    const channel = await channelOf(access);
    await keepLink(lasting, channel); await deed(user, `Connected the YouTube channel ${channel.title}`);
    to.searchParams.set("connected", "1");
  } catch (e) {
    if (e instanceof YouTubeError) { console.warn("[youtube]", e.message); to.searchParams.set("trouble", e.why); }
    // Not signed in, or not The Architect: the page itself knows what to do with them.
    else if (!(e instanceof AuthError)) { await fault("youtube", e); to.searchParams.set("trouble", "google"); }
  }
  const res = NextResponse.redirect(to);
  res.cookies.set("cc_youtube", "", { path: YOUTUBE_PATH, maxAge: 0 }); res.headers.set("Cache-Control", "no-store");
  return res;
}
