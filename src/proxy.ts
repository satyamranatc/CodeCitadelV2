import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "@/lib/auth0";
import { DEV_COOKIE, devAuthEnabled } from "@/lib/dev-auth";
import { keepQuiet } from "@/lib/keep-quiet";

/**
 * What Auth0's library answers when a sign-in breaks off (cancelled, an old link, back pressed, Auth0 not reachable) is one line of
 * plain text on a white page. People get our sign-in page instead, which also sends anyone who is signed in already straight on.
 */
async function kindly(res: NextResponse, request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (res.status < 400 || !["/auth/login", "/auth/callback", "/auth/logout"].includes(pathname)) return res;
  console.error("[sign-in]", pathname, res.status, (await res.text()).slice(0, 200));
  const to = NextResponse.redirect(new URL(pathname === "/auth/logout" ? "/" : "/login?again=1", request.url));
  for (const cookie of res.cookies.getAll()) to.cookies.set(cookie);
  to.headers.set("Cache-Control", "no-store");
  return to;
}

/** Runs the Auth0 SDK: serves /auth/* and keeps the session fresh. Pages do their own role checks. */
export async function proxy(request: NextRequest) {
  const currentPath = request.nextUrl.pathname + request.nextUrl.search;
  // The local test accounts have a cookie of their own.
  if (devAuthEnabled && request.nextUrl.pathname === "/auth/logout" && (!auth0 || request.cookies.has(DEV_COOKIE))) { const out = NextResponse.redirect(new URL("/", request.url)); out.cookies.delete(DEV_COOKIE); return out; }
  if (!auth0) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-pathname", currentPath);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const res = await kindly(await auth0.middleware(request), request);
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
 *  - The landing page, practice, notes, the callback and hiring forms, Aethria's room and recordings, and llms.txt are the same for everybody and come from the CDN.
 *  - Prefetches, which are guesses about where someone may go next.
 */
export const config = {
  matcher: [{
    source: "/((?!api/|_next/|callback$|hire$|aethria$|privacy$|terms$|delete-account$|(?:practice|notes)(?:/|$)|design/(?:face|photo)-|opengraph-image|llms(?:\\.txt|/)|logo|email/|voice/|favicon.ico|icon.svg|icon-|\\.well-known|apple-icon|manifest.webmanifest|sw\\.js$|sitemap.xml|robots.txt).+)",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
