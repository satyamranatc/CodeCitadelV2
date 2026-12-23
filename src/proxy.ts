import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "@/lib/auth0";
import { keepQuiet } from "@/lib/keep-quiet";

/** Runs the Auth0 SDK: serves /auth/* and keeps the session fresh. Pages do their own role checks. */
export async function proxy(request: NextRequest) {
  const currentPath = request.nextUrl.pathname + request.nextUrl.search;
  if (!auth0) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-pathname", currentPath);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const res = await auth0.middleware(request);
  if (request.headers.has("next-action")) keepQuiet(res);
  if (!request.nextUrl.pathname.startsWith("/auth/") && res.headers.get("x-middleware-next") === "1") {
    const existing = res.headers.get("x-middleware-override-headers");
    if (existing) {
      const keys = existing.split(",");
      if (!keys.includes("x-pathname")) keys.push("x-pathname");
      res.headers.set("x-middleware-override-headers", keys.join(","));
      res.headers.set("x-middleware-request-x-pathname", currentPath);
    } else {
      const keys: string[] = [];
      request.headers.forEach((value, key) => {
        res.headers.set(`x-middleware-request-${key}`, value);
        keys.push(key);
      });
      res.headers.set("x-middleware-request-x-pathname", currentPath);
      if (!keys.includes("x-pathname")) keys.push("x-pathname");
      res.headers.set("x-middleware-override-headers", keys.join(","));
    }
  }
  return res;
}

/**
 * Left out because they don't need it, and each run costs CPU on the free plan:
 *  - /api routes read the encrypted session cookie themselves. Page visits keep that cookie fresh.
 *  - The landing page, practice, notes, the callback and hiring forms and llms.txt are the same for everybody and come from the CDN.
 *  - Prefetches, which are guesses about where someone may go next.
 */
export const config = {
  matcher: [{
    source: "/((?!api/|_next/|callback$|hire$|privacy$|terms$|delete-account$|(?:practice|notes)(?:/|$)|design/(?:face|photo)-|opengraph-image|llms(?:\\.txt|/)|logo|email/|favicon.ico|icon.svg|icon-|\\.well-known|apple-icon|manifest.webmanifest|sitemap.xml|robots.txt).+)",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
