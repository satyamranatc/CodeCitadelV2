import { api, UserError } from "@/lib/action";
import { AuthError } from "@/lib/session";
import { view } from "@/server/app-views";

/** Everything the phone app shows, one screen per request. */
export async function GET(req: Request, { params }: RouteContext<"/api/app/view/[...path]">) {
  return api(async () => {
    if (!req.headers.get("authorization")) throw new AuthError("Sign in again.");
    const found = await view((await params).path, new URL(req.url).searchParams);
    if (found === null) throw new UserError("That isn't here any more, or you don't have access to it.");
    return found;
  });
}
