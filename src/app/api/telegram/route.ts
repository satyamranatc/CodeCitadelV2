import { api } from "@/lib/action";
import { requirePollingUser } from "@/lib/session";
import { askTelegram } from "@/server/telegram";

/** Whether this student still has to connect Telegram. The window that asks reads it before it opens, and again while it waits for them to press Start. */
export async function GET(req: Request) {
  return api(async () => askTelegram(await requirePollingUser("student"), new URL(req.url).searchParams.has("qr")));
}
