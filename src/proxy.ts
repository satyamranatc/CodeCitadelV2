import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "@/lib/auth0";

/** Runs the Auth0 SDK: serves /auth/* and keeps the session fresh. Pages do their own role checks. */
export async function proxy(request: NextRequest) {
  return auth0 ? auth0.middleware(request) : NextResponse.next();
}

/**
 * Left out because they don't need it, and each run costs CPU on the free plan:
 *  - /api routes read the encrypted session cookie themselves. Page visits keep that cookie fresh.
 *  - The landing page, courses, practice, notes, callback form and llms.txt are the same for everybody and come from the CDN.
 *  - Prefetches, which are guesses about where someone may go next.
 */
export const config = {
  matcher: [{
    source: "/((?!api/|_next/|callback$|(?:courses|practice|notes)(?:/|$)|opengraph-image|llms.txt|logo|favicon.ico|icon.svg|icon-|\\.well-known|apple-icon|manifest.webmanifest|sitemap.xml|robots.txt).+)",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
