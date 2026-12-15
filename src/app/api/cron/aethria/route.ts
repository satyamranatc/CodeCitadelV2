import { publishDailyAethriaPosts } from "@/server/aethria";

/** Daily scheduled endpoint (or manual trigger with CRON_SECRET) that publishes Aethria's 2 daily posts. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const ids = await publishDailyAethriaPosts();
  return Response.json({ ok: true, published: ids.length, ids });
}
