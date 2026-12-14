import { api } from "@/lib/action";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { classesForSheet } from "@/server/sheet";

/** Read-only, and only with the key from Settings. A website sign-in is not enough, so no page can call it through a browser. */
export async function GET(req: Request) {
  return api(async () => {
    await rateLimit("sheet", await clientIp(), 60, 600);
    return classesForSheet(req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? "");
  });
}
