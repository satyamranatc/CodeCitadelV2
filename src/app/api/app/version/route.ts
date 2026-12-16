import type { NewestApp } from "@/lib/app-api";
import { APP_VERSION, GET_APP } from "@/lib/app-release";
import { isNewer } from "@/lib/newer";

/** The newest phone app, for a phone that says which one it `have`s. Public, and the CDN keeps the answer for each version. */
export function GET(req: Request) {
  const have = new URL(req.url).searchParams.get("have") ?? "";
  return Response.json({ version: APP_VERSION, newer: isNewer(APP_VERSION, have), url: GET_APP } satisfies NewestApp, { headers: { "Cache-Control": "public, max-age=0, s-maxage=600" } });
}
