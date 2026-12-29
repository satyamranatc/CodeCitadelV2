import { NextResponse } from "next/server";
import { refuseOtherSites, SlowDown } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import { newTry, YOUTUBE_PATH, youtubeReady } from "@/lib/youtube";

/** Sends The Architect to Google, which asks them whether CodeCitadel may add videos to their channel. */
export async function GET(req: Request) {
  const page = new URL("/admin/youtube", SITE_URL);
  try { refuseOtherSites(req); const user = await requireUser("admin"); await connectDb(); await rateLimit("youtube", user.id, 10, 600); }
  catch (e) { if (e instanceof SlowDown) page.searchParams.set("trouble", "slow"); return NextResponse.redirect(page); }
  if (!youtubeReady()) return NextResponse.redirect(page);
  const { url, kept } = newTry(), res = NextResponse.redirect(url);
  // "lax", because the way back starts on Google's page.
  res.cookies.set("cc_youtube", kept, { httpOnly: true, secure: SITE_URL.startsWith("https:"), sameSite: "lax", path: YOUTUBE_PATH, maxAge: 600 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
